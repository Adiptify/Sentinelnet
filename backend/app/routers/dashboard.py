from fastapi import APIRouter
from app.models.schemas import DashboardSummarySchema
from app.database import devices_col, canaries_col, incidents_col, alerts_col

router = APIRouter(tags=["Dashboard"])

@router.get("/", response_model=DashboardSummarySchema)
async def get_dashboard_summary():
    # Calculate total devices
    devices_cursor = devices_col.find({})
    devices = [doc async for doc in devices_cursor]
    total_devices = len(devices)
    online_devices = sum(1 for d in devices if d.get("status") == "online")
    isolated_devices = sum(1 for d in devices if d.get("is_isolated") is True)
    
    # Calculate incidents
    incidents_cursor = incidents_col.find({})
    incidents = [doc async for doc in incidents_cursor]
    active_incidents = sum(1 for i in incidents if i.get("status") in ["open", "active"])
    
    # Calculate canary triggers (using trigger_count sum)
    canaries_cursor = canaries_col.find({})
    canaries = [doc async for doc in canaries_cursor]
    canary_triggers = sum(c.get("trigger_count", 0) for c in canaries)
    
    # Calculate critical alerts
    alerts_cursor = alerts_col.find({})
    alerts = [doc async for doc in alerts_cursor]
    critical_alerts = sum(1 for a in alerts if a.get("severity") == "critical")
    
    return {
        "dashboard_metrics": {
            "total_devices": total_devices,
            "online_devices": online_devices,
            "isolated_devices": isolated_devices,
            "active_incidents": active_incidents,
            "canary_triggers": canary_triggers,
            "critical_alerts": critical_alerts
        }
    }
