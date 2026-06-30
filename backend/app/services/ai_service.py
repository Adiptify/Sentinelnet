import anthropic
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

async def query_ai(question: str, context: dict, scenario_id: str) -> dict:
    if not settings.anthropic_api_key:
        return {'answer': _offline_answer(scenario_id, question), 'offline': True}

    try:
        # P-07 specified 'claude-sonnet-4-6' as the model to use
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        system = (
            'You are a cybersecurity analyst assistant for a deception lab simulation. '
            'Answer questions using only the simulation context provided. Be concise.'
        )
        user_content = f'Context: {json.dumps(context, default=str)}\n\nQuestion: {question}'
        
        message = await client.messages.create(
            model='claude-sonnet-4-6',
            max_tokens=600,
            system=system,
            messages=[{'role': 'user', 'content': user_content}]
        )
        return {'answer': message.content[0].text, 'offline': False}

    except anthropic.RateLimitError:
        import asyncio
        await asyncio.sleep(5)
        try:
            message = await client.messages.create(
                model='claude-sonnet-4-6',
                max_tokens=600,
                system=system,
                messages=[{'role': 'user', 'content': user_content}]
            )
            return {'answer': message.content[0].text, 'offline': False}
        except Exception as e:
            logger.error(f"Error in AI query retry: {e}")
            return {'answer': _offline_answer(scenario_id, question), 'offline': True}
    except Exception as e:
        logger.error(f"Error in AI query: {e}")
        return {'answer': _offline_answer(scenario_id, question), 'offline': True}

async def generate_topology(prompt: str) -> dict:
    if not settings.anthropic_api_key:
        return {'error': 'AI topology generation requires ANTHROPIC_API_KEY.'}

    try:
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        system = (
            'You are a network topology generator. Return ONLY valid JSON matching this schema:\n'
            '{ name: string, devices: [{ id, type, label, position:{x,y}, canaries:[], status:"healthy", metrics:{cpu:0,ram:0,pktSent:0,pktRecv:0} }],\n'
            'edges: [{ id, source, target, status:"active" }] }\n'
            'device types: router switch firewall gateway workstation plc hmi mqtt_broker camera sensor server attacker canary_node.\n'
            'No markdown, no explanation, JSON only.'
        )
        
        msg = await client.messages.create(
            model='claude-sonnet-4-6',
            max_tokens=1200,
            system=system,
            messages=[{'role': 'user', 'content': prompt}]
        )
        
        text = msg.content[0].text.strip()
        # Find JSON boundaries if markdown blocks leaked
        if '```json' in text:
            text = text.split('```json')[1].split('```')[0].strip()
        elif '```' in text:
            text = text.split('```')[1].split('```')[0].strip()
            
        return json.loads(text)
    except Exception as e:
        logger.error(f"Error generating topology: {e}")
        return {'error': f"Failed to generate topology: {str(e)}"}
