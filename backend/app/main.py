from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import socketio
import logging
from app.config import settings
from app.routers import health, topologies, simulations, ai, reports, devices, canaries, alerts, incidents, quarantines, dashboard
from app.core.socket_manager import sio

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title='Canary Guardian API', version='1.0.0')

# CORS setup
origins = [o.strip() for o in settings.cors_origins.split(',')]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers (Nginx strips /api, so we register them directly)
app.include_router(health.router)
app.include_router(topologies.router, prefix="/topologies")
app.include_router(simulations.router, prefix="/simulations")
app.include_router(ai.router, prefix="/ai")
app.include_router(reports.router, prefix="/reports")
app.include_router(devices.router, prefix="/devices")
app.include_router(canaries.router, prefix="/canaries")
app.include_router(alerts.router, prefix="/alerts")
app.include_router(incidents.router, prefix="/incidents")
app.include_router(quarantines.router, prefix="/quarantines")
app.include_router(dashboard.router, prefix="/dashboard")

# Wrap the FastAPI app with Socket.IO ASGIApp (intercepts /ws/socket.io, routes other calls to FastAPI)
app = socketio.ASGIApp(sio, other_asgi_app=app, socketio_path='ws/socket.io')

logger.info("FastAPI + Socket.IO Canary Guardian app initialized successfully.")
