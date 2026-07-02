from typing import List, Optional, Any, Dict
from pydantic import BaseModel
from datetime import datetime

class DeviceSchema(BaseModel):
    device_id: str
    device_name: str
    device_type: str
    vendor: str
    ip_address: str
    mac_address: str
    firmware_version: str
    network_zone: str
    status: str
    risk_score: int
    is_isolated: bool
    last_seen: datetime
    created_at: datetime

class CanaryTokenSchema(BaseModel):
    token_id: str
    name: str
    token_type: str
    description: str
    host_ip: str
    port: int
    deployment_zone: str
    status: str
    trigger_count: int
    last_triggered: Optional[datetime] = None
    created_at: datetime

class SourceSchema(BaseModel):
    device_id: str
    ip: str
    mac: str
    device_name: str

class DestinationSchema(BaseModel):
    token_id: str
    service: str
    ip: str
    port: int

class MitreAttackSchema(BaseModel):
    tactic: str
    technique_id: str
    technique_name: str

class AlertEventSchema(BaseModel):
    event_id: str
    timestamp: datetime
    source: SourceSchema
    destination: DestinationSchema
    event_type: str
    action: str
    severity: str
    mitre_attack: MitreAttackSchema
    details: Dict[str, Any]
    status: str

class ResponseActionSchema(BaseModel):
    action: str
    status: str
    timestamp: datetime

class IncidentSchema(BaseModel):
    incident_id: str
    event_id: str
    device_id: str
    title: str
    description: str
    severity: str
    status: str
    assigned_to: str
    created_at: datetime
    updated_at: datetime
    response_actions: List[ResponseActionSchema]

class QuarantineSchema(BaseModel):
    quarantine_id: str
    device_id: str
    reason: str
    isolated_at: datetime
    quarantine_type: str
    is_active: bool
    released_at: Optional[datetime] = None

class DashboardMetricsSchema(BaseModel):
    total_devices: int
    online_devices: int
    isolated_devices: int
    active_incidents: int
    canary_triggers: int
    critical_alerts: int

class DashboardSummarySchema(BaseModel):
    dashboard_metrics: DashboardMetricsSchema

class WebsocketPayloadSchema(BaseModel):
    event_id: str
    device_name: str
    source_ip: str
    service: str
    severity: str
    timestamp: datetime

class WebsocketEventSchema(BaseModel):
    event: str
    payload: WebsocketPayloadSchema
