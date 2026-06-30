import uuid
import time
from pydantic import BaseModel
from app.models.simulation import SimEvent
from app.models.topology import Topology
from app.services.simulation_engine import TRIGGER_MAP

class CanaryAlert(BaseModel):
    id: str
    canary_type: str
    device_id: str
    device_label: str
    timestamp: int  # ms since epoch

def evaluate(session_id: str, event: SimEvent, topology: Topology) -> list[CanaryAlert]:
    alerts = []
    
    # Check if the attack type is mapping to any canary triggers
    canary_trigger_types = TRIGGER_MAP.get(event.attack_type, [])
    if not canary_trigger_types:
        return alerts

    # Find the target device in the topology
    target_device = None
    for d in topology.devices:
        if d.id == event.target:
            target_device = d
            break
            
    if not target_device:
        return alerts

    # If the target device has any of the triggered canary types armed
    for armed_canary in target_device.canaries:
        if armed_canary in canary_trigger_types:
            # Create a CanaryAlert
            alert_id = str(uuid.uuid4())
            alert = CanaryAlert(
                id=alert_id,
                canary_type=armed_canary,
                device_id=target_device.id,
                device_label=target_device.label,
                timestamp=int(time.time() * 1000)
            )
            alerts.append(alert)
            
            # Associate the event with the canary trigger
            event.canary_id = alert_id
            
    return alerts
