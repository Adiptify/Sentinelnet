import ollama
import json
import logging
from pathlib import Path
from app.config import settings

logger = logging.getLogger(__name__)

# Load offline answers once at import
_offline_path = Path(__file__).parent.parent.parent / 'offline_answers.json'
_offline: dict = {}

if _offline_path.exists():
    try:
        _offline = json.loads(_offline_path.read_text())
    except Exception as e:
        logger.error(f"Failed to read offline_answers.json: {e}")
else:
    logger.warning(f"offline_answers.json not found at {_offline_path.absolute()}")

SCENARIO_KEY_MAP = {
    'credential_harvesting': 'credential_harvesting',
    'config_theft':          'credential_harvesting',
    'camera_plc_move':       'lateral_movement',
    'plc_gateway_move':      'lateral_movement',
    'mqtt_abuse':            'mqtt_abuse',
    'config_ransomware':     'credential_harvesting',
    'port_scan':             'credential_harvesting',
    'service_discovery':     'credential_harvesting',
    'arp_scan':              'credential_harvesting',
}

QUESTION_KEY_MAP = [
    ('isolat', 'why_isolated'),
    ('effective', 'most_effective'),
    ('lateral', 'how_lateral'),
]

def _offline_answer(scenario_id: str, question: str) -> str:
    key = SCENARIO_KEY_MAP.get(scenario_id, 'credential_harvesting')
    answers = _offline.get(key, {})
    for kw, ans_key in QUESTION_KEY_MAP:
        if kw in question.lower() and ans_key in answers:
            return answers[ans_key]
    return answers.get('prevention', 'No offline answer available for this question.')

def _get_ollama_client() -> ollama.AsyncClient:
    headers = None
    if settings.ollama_api_key:
        headers = {"Authorization": f"Bearer {settings.ollama_api_key}"}
    
    # Modern versions of ollama python client accept headers
    try:
        return ollama.AsyncClient(host=settings.ollama_base_url, headers=headers)
    except TypeError:
        # Fallback if the installed version doesn't support headers parameter
        return ollama.AsyncClient(host=settings.ollama_base_url)

async def query_ai(question: str, context: dict, scenario_id: str) -> dict:
    try:
        client = _get_ollama_client()
        system = (
            'You are a cybersecurity analyst assistant for a deception lab simulation. '
            'Answer questions using only the simulation context provided. Be concise.'
        )
        user_content = f'Context: {json.dumps(context, default=str)}\n\nQuestion: {question}'
        
        response = await client.chat(
            model=settings.ollama_model,
            messages=[
                {'role': 'system', 'content': system},
                {'role': 'user', 'content': user_content}
            ]
        )
        return {'answer': response['message']['content'], 'offline': False}

    except Exception as e:
        logger.error(f"Error in AI query (Ollama): {e}")
        return {'answer': _offline_answer(scenario_id, question), 'offline': True}

async def generate_topology(prompt: str) -> dict:
    try:
        client = _get_ollama_client()
        system = (
            'You are a network topology generator. Return ONLY valid JSON matching this schema:\n'
            '{ "name": "string", "devices": [{ "id": "string", "type": "string", "label": "string", "position": {"x": 0, "y": 0}, "canaries": [], "status": "healthy", "metrics": {"cpu": 0, "ram": 0, "pktSent": 0, "pktRecv": 0} }],\n'
            '"edges": [{ "id": "string", "source": "string", "target": "string", "status": "active" }] }\n'
            'device types: router switch firewall gateway workstation plc hmi mqtt_broker camera sensor server attacker canary_node.\n'
            'No markdown, no explanation, JSON only.'
        )
        
        response = await client.chat(
            model=settings.ollama_model,
            messages=[
                {'role': 'system', 'content': system},
                {'role': 'user', 'content': prompt}
            ]
        )
        
        text = response['message']['content'].strip()
        # Find JSON boundaries if markdown blocks leaked
        if '```json' in text:
            text = text.split('```json')[1].split('```')[0].strip()
        elif '```' in text:
            text = text.split('```')[1].split('```')[0].strip()
            
        return json.loads(text)
    except Exception as e:
        logger.error(f"Error generating topology via Ollama: {e}")
        return {'error': f"Failed to generate topology: {str(e)}"}
