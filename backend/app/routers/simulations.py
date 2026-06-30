from fastapi import APIRouter, HTTPException, BackgroundTasks, Body
from app.models.simulation import StartSimRequest, Session
from app.services import simulation_engine
from app.core.socket_manager import sio
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post('/start')
async def start_simulation(background_tasks: BackgroundTasks, req: StartSimRequest = Body(...)):
    # Validate topology devices presence
    if not req.topology.devices:
        raise HTTPException(status_code=422, detail="Topology must have at least one device.")

    # Validate scenario existence
    if req.scenario_id not in simulation_engine.SCENARIO_TEMPLATES:
        raise HTTPException(
            status_code=422,
            detail=f"Scenario '{req.scenario_id}' does not exist. Available: {list(simulation_engine.SCENARIO_TEMPLATES.keys())}"
        )

    # Trigger playback loop as a background task
    try:
        session_id = await simulation_engine.run_simulation(sio, None, req.model_dump())
        return {'session_id': session_id}
    except Exception as e:
        logger.error(f"Error starting simulation: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/{session_id}')
async def get_session(session_id: str):
    state = await simulation_engine.get_session_state(session_id)
    if not state:
        raise HTTPException(status_code=404, detail="Session not found")
    return state

@router.post('/{session_id}/pause')
async def pause_session(session_id: str):
    state = await simulation_engine.get_session_state(session_id)
    if not state:
        raise HTTPException(status_code=404, detail="Session not found")
    await simulation_engine.pause_simulation(session_id)
    return {'status': 'paused'}

@router.post('/{session_id}/resume')
async def resume_session(session_id: str):
    state = await simulation_engine.get_session_state(session_id)
    if not state:
        raise HTTPException(status_code=404, detail="Session not found")
    await simulation_engine.resume_simulation(session_id)
    return {'status': 'resumed'}
