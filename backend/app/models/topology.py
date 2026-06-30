from pydantic import BaseModel, Field
from typing import Literal

DeviceType = Literal[
    'router', 'switch', 'firewall', 'gateway', 'workstation',
    'plc', 'hmi', 'mqtt_broker', 'camera', 'sensor', 'server',
    'attacker', 'canary_node'
]

DeviceStatus = Literal['healthy', 'suspicious', 'compromised', 'isolated', 'offline']

CanaryType = Literal['credential', 'ssh_key', 'api_key', 'mqtt', 'url', 'config_file']

EdgeStatus = Literal['active', 'under_attack', 'isolated', 'inactive']

Severity = Literal['INFO', 'WARNING', 'CRITICAL']

class DeviceMetrics(BaseModel):
    cpu: float = 0.0
    ram: float = 0.0
    pktSent: int = Field(0, serialization_alias='pktSent', validation_alias='pktSent')
    pktRecv: int = Field(0, serialization_alias='pktRecv', validation_alias='pktRecv')

    class Config:
        populate_by_name = True

class Device(BaseModel):
    id: str
    type: DeviceType
    label: str
    status: DeviceStatus = 'healthy'
    position: dict[str, float] = {'x': 0.0, 'y': 0.0}
    canaries: list[CanaryType] = []
    metrics: DeviceMetrics = Field(default_factory=DeviceMetrics)

class Edge(BaseModel):
    id: str
    source: str
    target: str
    status: EdgeStatus = 'active'

class Topology(BaseModel):
    id: str | None = None
    name: str = 'Untitled'
    devices: list[Device] = []
    edges: list[Edge] = []
