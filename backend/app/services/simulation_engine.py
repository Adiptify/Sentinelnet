import random
import uuid
import asyncio
import logging
from datetime import datetime, timezone
from app.models.simulation import SimEvent, Session, StartSimRequest
from app.models.topology import Topology
from app.database import sessions_col


logger = logging.getLogger(__name__)

# Trigger Map
TRIGGER_MAP = {
    'credential_access': ['credential', 'ssh_key', 'api_key'],
    'config_access':     ['config_file', 'ssh_key'],
    'mqtt_sub':          ['mqtt'],
    'mqtt_pub':          ['mqtt'],
    'service_found':     ['url'],
    'lateral_move':      ['credential', 'mqtt'],
    'encrypt_start':     ['config_file'],
}

# Raw event templates for scenarios
SCENARIO_TEMPLATES = {
    'port_scan': [
        {'event': 'Port Scan Started', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'SYN packet flood on ports 1-1024'},
        {'event': 'Host Discovery Probe', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_2__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'ICMP Echo Request (Ping)'},
        {'event': 'Port Sweep Detected', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_3__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'SYN scan on port 80, 443'},
        {'event': 'TCP Syn Scan Active', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'SYN scan on port 22, 23'},
        {'event': 'Network Scanning Complete', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_2__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'Active scanning finished.'},
    ],
    'service_discovery': [
        {'event': 'Host Discovery Probe', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'ICMP Echo Request'},
        {'event': 'TCP Banner Grabbing', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'GET / HTTP/1.1'},
        {'event': 'HTTP Service Scan', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_2__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'OPTIONS / HTTP/1.1'},
        {'event': 'Decoy Service Exposed', 'severity': 'WARNING', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'service_found', 'payload_preview': 'GET /admin-portal.php HTTP/1.1'},
    ],
    'arp_scan': [
        {'event': 'ARP Probe Broadcast', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'ARP', 'attack_type': 'recon', 'payload_preview': 'Who has 192.168.1.50? Tell 192.168.1.100'},
        {'event': 'ARP Sweep Active', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_2__', 'protocol': 'ARP', 'attack_type': 'recon', 'payload_preview': 'Who has 192.168.1.51? Tell 192.168.1.100'},
        {'event': 'ARP Probe Broadcast', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_3__', 'protocol': 'ARP', 'attack_type': 'recon', 'payload_preview': 'Who has 192.168.1.52? Tell 192.168.1.100'},
        {'event': 'ARP Scan Finished', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'ARP', 'attack_type': 'recon', 'payload_preview': 'Complete network host ARP mapping.'},
    ],
    'credential_harvesting': [
        {'event': 'Port Scan Sweep', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'Port scan on SSH, FTP, HTTP ports.'},
        {'event': 'Credential File Access', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'credential_access', 'payload_preview': 'Attempted retrieval of config: admin.txt'},
    ],
    'config_theft': [
        {'event': 'Port Scan Sweep', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'Port scan on HTTP/HTTPS admin panels.'},
        {'event': 'System Configuration Access', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'config_access', 'payload_preview': 'Attempted download of router.conf'},
    ],
    'camera_plc_move': [
        {'event': 'Vulnerability Scan', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'Exploit scanner running against IP cameras.'},
        {'event': 'Camera Credential Harvested', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'credential_access', 'payload_preview': 'Extracted camera credentials: passwords.txt'},
        {'event': 'Lateral Movement to PLC', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_2__', 'protocol': 'TCP', 'attack_type': 'lateral_move', 'payload_preview': 'SSH session initiated using harvested credentials'},
    ],
    'plc_gateway_move': [
        {'event': 'PLC Configuration Theft', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'credential_access', 'payload_preview': 'Extracted gateway backup_key.pem from PLC memory.'},
        {'event': 'Lateral Movement to Gateway', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_2__', 'protocol': 'TCP', 'attack_type': 'lateral_move', 'payload_preview': 'Attempted SSH remote login to Core Gateway'},
    ],
    'mqtt_abuse': [
        {'event': 'MQTT Broker Discovery', 'severity': 'INFO', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'recon', 'payload_preview': 'TCP connect check on MQTT port 1883.'},
        {'event': 'MQTT Topic Subscription Attempt', 'severity': 'WARNING', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'MQTT', 'attack_type': 'mqtt_sub', 'payload_preview': 'SUBSCRIBE to topic: iot/devices/control'},
        {'event': 'MQTT Malicious Command Publish', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'MQTT', 'attack_type': 'mqtt_pub', 'payload_preview': 'PUBLISH to topic: iot/devices/control, payload: {"status": "shutdown"}'},
    ],
    'config_ransomware': [
        {'event': 'System Configuration Access', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'config_access', 'payload_preview': 'Access configuration files: router.conf'},
        {'event': 'Ransomware Encryption Started', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'encrypt_start', 'payload_preview': 'AES encryption initiated on configurations and binary logs.'},
        {'event': 'Ransomware Note Drop', 'severity': 'CRITICAL', 'source': '__attacker__', 'target': '__target_1__', 'protocol': 'TCP', 'attack_type': 'ransom_note', 'payload_preview': 'File write: YOUR_FILES_ARE_ENCRYPTED.txt'},
    ],
}

# Session Store
sessions: dict[str, Session] = {}

# Active background tasks
playback_tasks: dict[str, asyncio.Task] = {}

def resolve_events(scenario_id: str, topology: Topology, seed: int) -> list[SimEvent]:
    rng = random.Random(seed)
    templates = SCENARIO_TEMPLATES.get(scenario_id, [])
    
    # Find attacker device
    attacker = None
    for d in topology.devices:
        if d.type == 'attacker':
            attacker = d
            break
    if not attacker:
        attacker = topology.devices[0] if topology.devices else None

    # Find target devices
    targets = [d for d in topology.devices if d.id != (attacker.id if attacker else '')]
    rng.shuffle(targets)

    # Fallback to attacker itself if there are no targets
    if not targets and attacker:
        targets = [attacker]

    events = []
    current_time_offset = 0

    for temp in templates:
        # Resolve target variables
        src = temp['source'].replace('__attacker__', attacker.id if attacker else 'attacker')
        tgt = temp['target']
        
        # Resolve targets matching templates __target_1__, __target_2__ etc
        if '__target_1__' in tgt:
            tgt = targets[0].id if len(targets) > 0 else 'target_1'
        elif '__target_2__' in tgt:
            tgt = targets[1].id if len(targets) > 1 else (targets[0].id if targets else 'target_2')
        elif '__target_3__' in tgt:
            tgt = targets[2].id if len(targets) > 2 else (targets[0].id if targets else 'target_3')
        else:
            # Check if there is an explicit target ID or template
            tgt = tgt.replace('__target_1__', targets[0].id if targets else 'target_1')

        # Add time offset: 3000ms ±rng.randint(0, 500)
        current_time_offset += 3000 + rng.randint(-500, 500)

        # Map protocol
        proto = temp.get('protocol', 'TCP')
        if 'scan' in temp['event'].lower():
            proto = 'TCP'
        elif 'arp' in temp['event'].lower():
            proto = 'ARP'
        elif 'mqtt' in temp['event'].lower() or 'mqtt' in temp.get('protocol', '').lower():
            proto = 'MQTT'

        event_obj = SimEvent(
            id=str(uuid.uuid4()),
            time_ms=current_time_offset,
            seed=seed,
            source=src,
            target=tgt,
            event=temp['event'],
            protocol=proto,
            attack_type=temp['attack_type'],
            payload_preview=temp['payload_preview'],
            canary_id=None,
            severity=temp['severity']
        )
        events.append(event_obj)

    return events

async def run_simulation(sio, sid, data: dict):
    # Parse StartSimRequest
    req = StartSimRequest(**data)
    session_id = str(uuid.uuid4())
    
    # Resolve deterministic events
    events = resolve_events(req.scenario_id, req.topology, req.seed)
    
    session = Session(
        id=session_id,
        topology=req.topology,
        scenario_id=req.scenario_id,
        seed=req.seed,
        speed=req.speed,
        status='running',
        events=[],
        alerts=[],
        started_at=datetime.now(timezone.utc).isoformat()
    )

    # Save to store and mongo
    sessions[session_id] = session
    await sessions_col.insert_one(session.model_dump())

    # Emit simulation_started to clients
    await sio.emit('simulation_started', {'session_id': session_id}, to=sid)

    # Launch background playback loop
    task = asyncio.create_task(_playback_loop(sio, session_id, events, req.speed))
    playback_tasks[session_id] = task
    return session_id

async def _playback_loop(sio, session_id, events, speed):
    prev_time = 0
    try:
        for event in events:
            # Check pause status
            while True:
                session = sessions.get(session_id)
                if not session:
                    return
                if session.status == 'running':
                    break
                elif session.status == 'complete':
                    return
                await asyncio.sleep(0.1)

            # Sleep relative delay
            delay = (event.time_ms - prev_time) / 1000 / speed
            await asyncio.sleep(max(0.0, delay))
            prev_time = event.time_ms

            # Get fresh session state (topology could have changed)
            session = sessions.get(session_id)
            if not session:
                return

            # Evaluate with detection engine (lazy import to avoid circular dependency)
            from app.services.detection_engine import evaluate
            triggered_alerts = evaluate(session_id, event, session.topology)
            
            # Emit alerts and update devices in response engine (lazy import)
            from app.services.response_engine import handle
            await handle(sio, session_id, event, triggered_alerts)

            # Append event to session in memory & MongoDB
            session.events.append(event)
            await sessions_col.update_one(
                {'id': session_id},
                {'$push': {'events': event.model_dump()}}
            )

        # Finish simulation playback
        sessions[session_id].status = 'complete'
        await sessions_col.update_one({'id': session_id}, {'$set': {'status': 'complete'}})
        await sio.emit('simulation_complete', {'session_id': session_id})
        logger.info(f"Playback complete for session {session_id}")

    except asyncio.CancelledError:
        logger.info(f"Playback loop cancelled for session {session_id}")
    except Exception as e:
        logger.error(f"Error in playback loop: {e}", exc_info=True)

async def pause_simulation(session_id: str):
    if session_id in sessions:
        sessions[session_id].status = 'paused'
        await sessions_col.update_one({'id': session_id}, {'$set': {'status': 'paused'}})
        logger.info(f"Simulation {session_id} paused.")

async def resume_simulation(session_id: str):
    if session_id in sessions:
        sessions[session_id].status = 'running'
        await sessions_col.update_one({'id': session_id}, {'$set': {'status': 'running'}})
        logger.info(f"Simulation {session_id} resumed.")

async def get_session_state(session_id: str) -> Session | None:
    return sessions.get(session_id)
