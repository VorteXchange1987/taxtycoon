from fastapi import APIRouter, HTTPException, Query
from models.game_models import (
    GameState, GameStateUpdate, GameEvent, EventImpact,
    CreateEventRequest, Building, UpgradeBuildingRequest,
    SaveGameRequest, LoadGameRequest
)
from services.game_service import GameService
import logging
import uuid

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/game", tags=["game"])

# Global game service (will be initialized in main)
game_service: GameService = None


def init_game_routes(db):
    global game_service
    game_service = GameService(db)


@router.get("/state")
async def get_game_state(session_id: str = Query(...)):
    """Get current game state"""
    try:
        state = await game_service.get_or_create_game_state(session_id)
        return state.dict()
    except Exception as e:
        logger.error(f"Error getting game state: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/update-state")
async def update_game_state(update: GameStateUpdate, session_id: str = Query(...)):
    """Update game state field"""
    try:
        state = await game_service.update_game_state(session_id, update.field, update.value)
        return {"success": True, "newState": state.dict()}
    except Exception as e:
        logger.error(f"Error updating game state: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/tick")
async def game_tick(session_id: str = Query(...)):
    """Execute game tick"""
    try:
        state = await game_service.game_tick(session_id)
        return state.dict()
    except Exception as e:
        logger.error(f"Error in game tick: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/events")
async def get_events(session_id: str = Query(...), limit: int = Query(10)):
    """Get recent events"""
    try:
        events = await game_service.get_events(session_id, limit)
        return [event.dict() for event in events]
    except Exception as e:
        logger.error(f"Error getting events: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/events")
async def create_event(event: CreateEventRequest, session_id: str = Query(...)):
    """Create a new event"""
    try:
        new_event = GameEvent(
            session_id=session_id,
            type=event.type,
            title=event.title,
            description=event.description,
            impact=event.impact or EventImpact()
        )
        await game_service.db.events.insert_one(new_event.dict())
        return {"success": True, "event": new_event.dict()}
    except Exception as e:
        logger.error(f"Error creating event: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/buildings")
async def get_buildings(session_id: str = Query(...)):
    """Get all buildings"""
    try:
        buildings = await game_service.get_buildings(session_id)
        return [building.dict() for building in buildings]
    except Exception as e:
        logger.error(f"Error getting buildings: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/buildings/upgrade")
async def upgrade_building(request: UpgradeBuildingRequest, session_id: str = Query(...)):
    """Upgrade a building"""
    try:
        result = await game_service.upgrade_building(session_id, request.building_id)
        return {"success": True, **result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error upgrading building: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/save")
async def save_game(request: SaveGameRequest):
    """Save game state"""
    try:
        save_id = await game_service.save_game(request.session_id, request.save_name)
        return {"success": True, "saveId": save_id}
    except Exception as e:
        logger.error(f"Error saving game: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/saves")
async def get_saves():
    """Get all saved games"""
    try:
        saves = await game_service.get_saves()
        return [save.dict() for save in saves]
    except Exception as e:
        logger.error(f"Error getting saves: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/load")
async def load_game(request: LoadGameRequest):
    """Load a saved game"""
    try:
        new_session_id = await game_service.load_game(request.save_id)
        state = await game_service.get_or_create_game_state(new_session_id)
        return {"success": True, "sessionId": new_session_id, "gameState": state.dict()}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Error loading game: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/new-session")
async def create_new_session():
    """Create a new game session"""
    try:
        new_session_id = str(uuid.uuid4())
        state = await game_service.get_or_create_game_state(new_session_id)
        return {"success": True, "sessionId": new_session_id, "gameState": state.dict()}
    except Exception as e:
        logger.error(f"Error creating new session: {e}")
        raise HTTPException(status_code=500, detail=str(e))
