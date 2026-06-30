from pydantic import BaseModel, Field
from typing import Literal
from app.models.topology import Topology, Severity

class SimEvent(BaseModel):
    id: str
    time_ms: int
    seed: int
    source: str
    target: str
    event: str
    protocol: str = 'TCP'
    attack_type: str = ''
    payload_preview: str = ''
    canary_id: str | None = None
    severity: Severity = 'INFO'

class StartSimRequest(BaseModel):
    topology: Topology
    scenario_id: str
    seed: int = 42
    speed: float = 1.0

class Session(BaseModel):
    id: str
    topology: Topology
    scenario_id: str
    seed: int
    speed: float
    status: Literal['running', 'paused', 'complete'] = 'running'
    events: list[SimEvent] = []
    alerts: list[dict] = []
    started_at: str  # ISO8601 string
