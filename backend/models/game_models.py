from pydantic import BaseModel, Field
from typing import Optional, Dict, List
from datetime import datetime
import uuid


class GameState(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    treasury: float = 50000
    tax_rate: int = 30
    police_budget: float = 20000
    propaganda_budget: float = 10000
    public_happiness: int = 60
    rebel_count: int = 0
    population: int = 1000
    day: int = 1
    is_paused: bool = False
    game_speed: int = 1
    last_update: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class GameStateUpdate(BaseModel):
    field: str
    value: float


class EventImpact(BaseModel):
    public_happiness: int = 0
    treasury: float = 0
    rebel_count: int = 0


class GameEvent(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    type: str  # 'news', 'warning', 'success', 'info'
    title: str
    description: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    impact: EventImpact = Field(default_factory=EventImpact)


class CreateEventRequest(BaseModel):
    type: str
    title: str
    description: str
    impact: Optional[EventImpact] = None


class Position(BaseModel):
    x: float
    y: float
    z: float


class Building(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    building_id: str
    name: str
    type: str
    position: Position
    level: int = 1
    max_level: int = 5
    upgrade_cost: float = 30000


class UpgradeBuildingRequest(BaseModel):
    building_id: str


class GameSave(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: Optional[str] = None
    save_name: str
    game_state: Dict
    buildings: List[Dict]
    events: List[Dict]
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class SaveGameRequest(BaseModel):
    save_name: str
    session_id: str


class LoadGameRequest(BaseModel):
    save_id: str
