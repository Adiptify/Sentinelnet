from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import IncidentSchema
from app.database import incidents_col

router = APIRouter(tags=["Incidents"])

@router.get("/", response_model=List[IncidentSchema])
async def list_incidents():
    cursor = incidents_col.find({})
    results = [doc async for doc in cursor]
    return results

@router.get("/{incident_id}", response_model=IncidentSchema)
async def get_incident(incident_id: str):
    doc = await incidents_col.find_one({"incident_id": incident_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return doc

@router.post("/", response_model=IncidentSchema)
async def create_incident(incident: IncidentSchema):
    doc = incident.model_dump()
    await incidents_col.insert_one(doc)
    return incident

@router.put("/{incident_id}", response_model=IncidentSchema)
async def update_incident(incident_id: str, incident: IncidentSchema):
    doc = incident.model_dump()
    await incidents_col.replace_one({"incident_id": incident_id}, doc)
    return incident

@router.delete("/{incident_id}")
async def delete_incident(incident_id: str):
    await incidents_col.delete_one({"incident_id": incident_id})
    return {"message": "Incident deleted"}
