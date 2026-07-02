import motor.motor_asyncio
from app.config import settings
import logging
import uuid

logger = logging.getLogger(__name__)

# ─── Mock In-Memory MongoDB Fallback ──────────────────────────────────────────

class InMemoryCollection:
    def __init__(self, name: str):
        self.name = name
        self.data = {}

    async def replace_one(self, filter_dict, doc, upsert=False):
        key = filter_dict.get('id') or doc.get('id') or str(uuid.uuid4())
        self.data[key] = doc
        return doc

    async def find_one(self, filter_dict, projection=None):
        key = filter_dict.get('id')
        doc = self.data.get(key)
        if doc:
            return dict(doc)
        return None

    async def delete_one(self, filter_dict):
        key = filter_dict.get('id')
        if key in self.data:
            del self.data[key]
            return {"deleted_count": 1}
        return {"deleted_count": 0}

    def find(self, filter_dict=None, projection=None):
        class MockCursor:
            def __init__(self, data_list):
                self.data_list = data_list
                self.index = 0

            def sort(self, key, direction=-1):
                try:
                    self.data_list.sort(key=lambda x: x.get(key, ''), reverse=(direction == -1))
                except Exception:
                    pass
                return self

            def limit(self, count):
                self.data_list = self.data_list[:count]
                return self

            def __aiter__(self):
                return self

            async def __anext__(self):
                if self.index >= len(self.data_list):
                    raise StopAsyncIteration
                val = self.data_list[self.index]
                self.index += 1
                return val

        return MockCursor(list(self.data.values()))

    async def insert_one(self, doc):
        key = doc.get('id') or str(uuid.uuid4())
        self.data[key] = doc
        return doc

    async def update_one(self, filter_dict, update_dict):
        key = filter_dict.get('id')
        doc = self.data.get(key)
        if doc:
            if '$push' in update_dict:
                for field, val in update_dict['$push'].items():
                    if field not in doc:
                        doc[field] = []
                    # If it has a model_dump (is Pydantic model), dump it
                    if hasattr(val, 'model_dump'):
                        val = val.model_dump()
                    doc[field].append(val)
            if '$set' in update_dict:
                for field, val in update_dict['$set'].items():
                    if hasattr(val, 'model_dump'):
                        val = val.model_dump()
                    doc[field] = val
        return doc

# Global state
use_in_memory = False
in_memory_db = {
    'topologies': InMemoryCollection('topologies'),
    'sessions': InMemoryCollection('sessions'),
    'reports': InMemoryCollection('reports'),
    'devices': InMemoryCollection('devices'),
    'canaries': InMemoryCollection('canaries'),
    'alerts': InMemoryCollection('alerts'),
    'incidents': InMemoryCollection('incidents'),
    'quarantines': InMemoryCollection('quarantines'),
}

# Initialize MongoDB client
try:
    client = motor.motor_asyncio.AsyncIOMotorClient(
        settings.mongo_url,
        serverSelectionTimeoutMS=1500
    )
    db = client[settings.mongo_db]
except Exception as e:
    logger.error(f"Failed to create MongoDB client: {e}. Activating memory fallback.")
    use_in_memory = True
    db = None

# ─── Collection Proxy Wrapper ──────────────────────────────────────────────────

class CollectionProxy:
    def __init__(self, name: str):
        self._name = name

    @property
    def target(self):
        global use_in_memory, db
        if use_in_memory or db is None:
            return in_memory_db[self._name]
        return db[self._name]

    async def replace_one(self, *args, **kwargs):
        try:
            return await self.target.replace_one(*args, **kwargs)
        except Exception as e:
            logger.warning(f"MongoDB replace_one operation failed ({e}). Falling back to in-memory storage.")
            use_in_memory = True
            return await self.target.replace_one(*args, **kwargs)

    async def find_one(self, *args, **kwargs):
        try:
            return await self.target.find_one(*args, **kwargs)
        except Exception as e:
            logger.warning(f"MongoDB find_one operation failed ({e}). Falling back to in-memory storage.")
            use_in_memory = True
            return await self.target.find_one(*args, **kwargs)

    def find(self, *args, **kwargs):
        try:
            # Check connection first to trigger fallback if offline
            return self.target.find(*args, **kwargs)
        except Exception as e:
            logger.warning(f"MongoDB find operation failed ({e}). Falling back to in-memory storage.")
            use_in_memory = True
            return self.target.find(*args, **kwargs)

    async def delete_one(self, *args, **kwargs):
        try:
            return await self.target.delete_one(*args, **kwargs)
        except Exception as e:
            logger.warning(f"MongoDB delete_one operation failed ({e}). Falling back to in-memory storage.")
            use_in_memory = True
            return await self.target.delete_one(*args, **kwargs)

    async def insert_one(self, *args, **kwargs):
        try:
            return await self.target.insert_one(*args, **kwargs)
        except Exception as e:
            logger.warning(f"MongoDB insert_one operation failed ({e}). Falling back to in-memory storage.")
            use_in_memory = True
            return await self.target.insert_one(*args, **kwargs)

    async def update_one(self, *args, **kwargs):
        try:
            return await self.target.update_one(*args, **kwargs)
        except Exception as e:
            logger.warning(f"MongoDB update_one operation failed ({e}). Falling back to in-memory storage.")
            use_in_memory = True
            return await self.target.update_one(*args, **kwargs)

# Export collection proxy wrappers
topologies_col = CollectionProxy('topologies')
sessions_col = CollectionProxy('sessions')
reports_col = CollectionProxy('reports')
devices_col = CollectionProxy('devices')
canaries_col = CollectionProxy('canaries')
alerts_col = CollectionProxy('alerts')
incidents_col = CollectionProxy('incidents')
quarantines_col = CollectionProxy('quarantines')

async def ping_db() -> bool:
    global use_in_memory
    if use_in_memory or db is None:
        return False
    try:
        await db.command('ping')
        return True
    except Exception:
        # Automatically trigger fallback if ping fails
        use_in_memory = True
        return False

# Connection check
async def check_connection():
    global use_in_memory
    if use_in_memory or db is None:
        return
    try:
        await db.command('ping')
        logger.info("Successfully connected to MongoDB server.")
    except Exception:
        logger.warning("MongoDB not detected on startup. Activating in-memory fallback storage.")
        use_in_memory = True

# Schedule connection check asynchronously
import asyncio
try:
    loop = asyncio.get_running_loop()
    if loop.is_running():
        loop.create_task(check_connection())
except RuntimeError:
    pass
