from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import DeviceSchema
from app.database import devices_col

router = APIRouter(tags=["Devices"])

@router.get("/", response_model=List[DeviceSchema])
async def list_devices():
    cursor = devices_col.find({})
    results = [doc async for doc in cursor]
    return results

@router.get("/{device_id}", response_model=DeviceSchema)
async def get_device(device_id: str):
    doc = await devices_col.find_one({"device_id": device_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Device not found")
    return doc

@router.post("/", response_model=DeviceSchema)
async def create_device(device: DeviceSchema):
    doc = device.model_dump()
    await devices_col.insert_one(doc)
    return device

@router.put("/{device_id}", response_model=DeviceSchema)
async def update_device(device_id: str, device: DeviceSchema):
    doc = device.model_dump()
    await devices_col.replace_one({"device_id": device_id}, doc)
    return device

@router.delete("/{device_id}")
async def delete_device(device_id: str):
    await devices_col.delete_one({"device_id": device_id})
    return {"message": "Device deleted"}
