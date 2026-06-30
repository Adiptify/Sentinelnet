from fastapi import APIRouter, HTTPException, Body
from app.services import ai_service
import json

router = APIRouter()

@router.post('/query')
async def query_ai(
    question: str = Body(..., embed=True),
    context: dict = Body(..., embed=True),
    scenario_id: str = Body('credential_harvesting', embed=True)
):
    try:
        res = await ai_service.query_ai(question, context, scenario_id)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post('/generate-topology')
async def generate_topology(
    prompt: str = Body(..., embed=True)
):
    res = await ai_service.generate_topology(prompt)
    if 'error' in res:
        raise HTTPException(status_code=422, detail=res['error'])
    return res
