from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import CanaryTokenSchema
from app.database import canaries_col

router = APIRouter(tags=["Canaries"])

@router.get("/", response_model=List[CanaryTokenSchema])
async def list_canaries():
    cursor = canaries_col.find({})
    results = [doc async for doc in cursor]
    return results

@router.get("/{token_id}", response_model=CanaryTokenSchema)
async def get_canary(token_id: str):
    doc = await canaries_col.find_one({"token_id": token_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Canary token not found")
    return doc

@router.post("/", response_model=CanaryTokenSchema)
async def create_canary(canary: CanaryTokenSchema):
    doc = canary.model_dump()
    await canaries_col.insert_one(doc)
    return canary

@router.put("/{token_id}", response_model=CanaryTokenSchema)
async def update_canary(token_id: str, canary: CanaryTokenSchema):
    doc = canary.model_dump()
    await canaries_col.replace_one({"token_id": token_id}, doc)
    return canary

@router.delete("/{token_id}")
async def delete_canary(token_id: str):
    await canaries_col.delete_one({"token_id": token_id})
    return {"message": "Canary token deleted"}
