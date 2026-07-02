from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import AlertEventSchema
from app.database import alerts_col

router = APIRouter(tags=["Alerts"])

@router.get("/", response_model=List[AlertEventSchema])
async def list_alerts():
    cursor = alerts_col.find({})
    results = [doc async for doc in cursor]
    return results

@router.get("/{event_id}", response_model=AlertEventSchema)
async def get_alert(event_id: str):
    doc = await alerts_col.find_one({"event_id": event_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Alert not found")
    return doc

@router.post("/", response_model=AlertEventSchema)
async def create_alert(alert: AlertEventSchema):
    doc = alert.model_dump()
    await alerts_col.insert_one(doc)
    return alert

@router.put("/{event_id}", response_model=AlertEventSchema)
async def update_alert(event_id: str, alert: AlertEventSchema):
    doc = alert.model_dump()
    await alerts_col.replace_one({"event_id": event_id}, doc)
    return alert

@router.delete("/{event_id}")
async def delete_alert(event_id: str):
    await alerts_col.delete_one({"event_id": event_id})
    return {"message": "Alert deleted"}
