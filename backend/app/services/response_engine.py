import random
import logging
from app.models.simulation import SimEvent
from app.services.detection_engine import CanaryAlert
from app.database import sessions_col

logger = logging.getLogger(__name__)

async def handle(sio, session_id: str, event: SimEvent, canary_alerts: list[CanaryAlert]):
    from app.services.simulation_engine import sessions

    session = sessions.get(session_id)
    if not session:
        return

    rng = random.Random(hash(event.id) & 0xFFFFFFFF)

    # 1. Determine packet visual colors
    # CRITICAL -> Red (#E63946), WARNING -> Amber (#FFC857), INFO -> Teal (#00B4D8)
    color = '#00B4D8'
    if event.severity == 'CRITICAL':
        color = '#E63946'
    elif event.severity == 'WARNING':
        color = '#FFC857'

    # Emit packet animation
    await sio.emit('packet_animate', {
        'session_id': session_id,
        'from': event.source,
        'to': event.target,
        'color': color,
    })

    # 2. Update Device Metrics live
    # CPU, RAM fluctuate randomly. Increment packet counts
    for device in session.topology.devices:
        if device.id == event.source:
            device.metrics.cpu = float(rng.randint(20, 90))
            device.metrics.ram = float(rng.randint(30, 80))
            device.metrics.pktSent += 1
            await sio.emit('device_metrics_update', {
                'device_id': device.id,
                'metrics': device.metrics.model_dump()
            })
        elif device.id == event.target:
            device.metrics.cpu = float(rng.randint(20, 90))
            device.metrics.ram = float(rng.randint(30, 80))
            device.metrics.pktRecv += 1
            await sio.emit('device_metrics_update', {
                'device_id': device.id,
                'metrics': device.metrics.model_dump()
            })

    # 3. Handle Canary Alerts & SOAR Action (Automated Isolation)
    if canary_alerts:
        for alert in canary_alerts:
            # Add alert to session lists
            alert_dict = alert.model_dump()
            session.alerts.append(alert_dict)
            await sessions_col.update_one(
                {'id': session_id},
                {'$push': {'alerts': alert_dict}}
            )

            # Trigger automated device isolation in topology
            for device in session.topology.devices:
                if device.id == alert.device_id:
                    device.status = 'isolated'
                    await sio.emit('device_update', {
                        'device_id': device.id,
                        'status': 'isolated'
                    })
                    break

            # Isolate all edges connected to the isolated device
            for edge in session.topology.edges:
                if edge.source == alert.device_id or edge.target == alert.device_id:
                    edge.status = 'isolated'
                    await sio.emit('edge_update', {
                        'edge_id': edge.id,
                        'status': 'isolated'
                    })

            # Emit alert socket events
            await sio.emit('alert_triggered', alert_dict)

            # Emit Toast Event for instant feedback
            toast_msg = f"⚠️ Canary Token Triggered on {alert.device_label} ({alert.canary_type.upper()})"
            await sio.emit('toast_triggered', {
                'message': toast_msg,
                'severity': 'CRITICAL'
            })

    # 4. Emit the timeline event
    await sio.emit('event_triggered', event.model_dump())
