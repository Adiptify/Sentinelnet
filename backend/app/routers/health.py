from fastapi import APIRouter
from app.database import ping_db

router = APIRouter()

@router.get('/health')
async def health():
    mongo_ok = await ping_db()
    return {
        'status': 'ok',
        'mongo': 'connected' if mongo_ok else 'disconnected'
    }
