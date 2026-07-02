from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import QuarantineSchema
from app.database import quarantines_col

router = APIRouter(tags=["Quarantines"])

@router.get("/", response_model=List[QuarantineSchema])
async def list_quarantines():
    cursor = quarantines_col.find({})
    results = [doc async for doc in cursor]
    return results

@router.get("/{quarantine_id}", response_model=QuarantineSchema)
async def get_quarantine(quarantine_id: str):
    doc = await quarantines_col.find_one({"quarantine_id": quarantine_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Quarantine not found")
    return doc

@router.post("/", response_model=QuarantineSchema)
async def create_quarantine(quarantine: QuarantineSchema):
    doc = quarantine.model_dump()
    await quarantines_col.insert_one(doc)
    return quarantine

@router.put("/{quarantine_id}", response_model=QuarantineSchema)
async def update_quarantine(quarantine_id: str, quarantine: QuarantineSchema):
    doc = quarantine.model_dump()
    await quarantines_col.replace_one({"quarantine_id": quarantine_id}, doc)
    return quarantine

@router.delete("/{quarantine_id}")
async def delete_quarantine(quarantine_id: str):
    await quarantines_col.delete_one({"quarantine_id": quarantine_id})
    return {"message": "Quarantine deleted"}
