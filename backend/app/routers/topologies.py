from fastapi import APIRouter, HTTPException, Body
from app.models.topology import Topology
from app.database import topologies_col
from datetime import datetime, timezone
import uuid

router = APIRouter()

@router.post('/')
async def save_topology(topology: Topology = Body(...)):
    if not topology.id:
        topology.id = str(uuid.uuid4())
        
    doc = topology.model_dump()
    doc['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    # Save or update in MongoDB
    await topologies_col.replace_one(
        {'id': topology.id},
        doc,
        upsert=True
    )
    return {'topology_id': topology.id}

@router.get('/{topology_id}')
async def get_topology(topology_id: str):
    doc = await topologies_col.find_one({'id': topology_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Topology not found")
        
    # Exclude mongo internal ID
    doc.pop('_id', None)
    return Topology(**doc)

@router.get('/')
async def list_topologies():
    cursor = topologies_col.find({}, {'id': 1, 'name': 1, 'updated_at': 1})
    cursor.sort('updated_at', -1).limit(20)
    
    results = []
    async for doc in cursor:
        results.append({
            'id': doc.get('id'),
            'name': doc.get('name', 'Untitled'),
            'updated_at': doc.get('updated_at')
        })
    return results
