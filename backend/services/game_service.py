import random
import uuid
from datetime import datetime, timedelta
from typing import List, Dict, Optional
from models.game_models import (
    GameState, GameEvent, Building, EventImpact,
    Position, GameSave
)
import logging

logger = logging.getLogger(__name__)


class GameService:
    def __init__(self, db):
        self.db = db
        self.random_events = [
            {
                'type': 'news',
                'title': 'Başkan Televizyona Çıktı',
                'description': '"Vergiler sadece zenginlere ödenecek" dedi, herkes şaşkın!',
                'impact': {'public_happiness': 5, 'treasury': 0, 'rebel_count': 0}
            },
            {
                'type': 'warning',
                'title': 'Halk Meydanında Toplantı',
                'description': 'Vatandaşlar vergi protestosu için toplanmaya başladı.',
                'impact': {'public_happiness': -5, 'treasury': 0, 'rebel_count': 3}
            },
            {
                'type': 'success',
                'title': 'Vergi Geliri Toplandı',
                'description': 'Bu ay ki vergi tahsilatı başarıyla tamamlandı.',
                'impact': {'public_happiness': 0, 'treasury': 5000, 'rebel_count': 0}
            },
            {
                'type': 'info',
                'title': 'Polis Grevi',
                'description': 'Polisler maaş zammı talep ediyor, dikkatli olun!',
                'impact': {'public_happiness': -3, 'treasury': 0, 'rebel_count': 5}
            },
            {
                'type': 'news',
                'title': 'Sarayda Elektrik Kesintisi',
                'description': 'Sarayın elektriği kesildi, başkan mumla dolaşıyor.',
                'impact': {'public_happiness': 3, 'treasury': 0, 'rebel_count': 0}
            },
            {
                'type': 'warning',
                'title': 'Vergi Kaçakçılığı Tespit Edildi',
                'description': 'Bazı memurlar parayı cebe indirmiş!',
                'impact': {'public_happiness': -2, 'treasury': -10000, 'rebel_count': 2}
            },
            {
                'type': 'info',
                'title': 'Turist Akını',
                'description': 'Sarayı görmek için turistler geldi, ekonomiye katkı var!',
                'impact': {'public_happiness': 2, 'treasury': 3000, 'rebel_count': 0}
            },
            {
                'type': 'success',
                'title': 'Propaganda Başarılı',
                'description': 'Devlet medyası halkı ikna etti, herkes mutlu!',
                'impact': {'public_happiness': 8, 'treasury': 0, 'rebel_count': -5}
            },
        ]

    async def get_or_create_game_state(self, session_id: str) -> GameState:
        """Get existing game state or create new one"""
        existing = await self.db.game_states.find_one({'session_id': session_id})
        
        if existing:
            return GameState(**existing)
        
        # Create new game state
        new_state = GameState(session_id=session_id)
        await self.db.game_states.insert_one(new_state.dict())
        
        # Create initial buildings
        await self._initialize_buildings(session_id)
        
        # Create welcome event
        welcome_event = GameEvent(
            session_id=session_id,
            type='info',
            title='Oyun Başladı',
            description='İktidarınız başladı. Halkı mutlu edin veya baskı kurun!',
            impact=EventImpact()
        )
        await self.db.events.insert_one(welcome_event.dict())
        
        logger.info(f"Created new game state for session: {session_id}")
        return new_state

    async def _initialize_buildings(self, session_id: str):
        """Initialize default buildings for a new game"""
        buildings = [
            Building(
                session_id=session_id,
                building_id='palace',
                name='Saray',
                type='palace',
                position=Position(x=0, y=0, z=-10),
                level=1,
                max_level=5,
                upgrade_cost=50000
            ),
            Building(
                session_id=session_id,
                building_id='tax-office',
                name='Vergi Dairesi',
                type='taxOffice',
                position=Position(x=-30, y=0, z=20),
                level=1,
                max_level=3,
                upgrade_cost=30000
            ),
            Building(
                session_id=session_id,
                building_id='police-station',
                name='Polis Karakolu',
                type='policeStation',
                position=Position(x=30, y=0, z=20),
                level=1,
                max_level=3,
                upgrade_cost=25000
            ),
            Building(
                session_id=session_id,
                building_id='square',
                name='Halk Meydanı',
                type='square',
                position=Position(x=0, y=0, z=45),
                level=1,
                max_level=1,
                upgrade_cost=0
            ),
        ]
        
        for building in buildings:
            await self.db.buildings.insert_one(building.dict())

    async def update_game_state(self, session_id: str, field: str, value: float) -> GameState:
        """Update a specific field in game state"""
        update_data = {
            field: value,
            'last_update': datetime.utcnow()
        }
        
        await self.db.game_states.update_one(
            {'session_id': session_id},
            {'$set': update_data}
        )
        
        return await self.get_or_create_game_state(session_id)

    async def game_tick(self, session_id: str) -> GameState:
        """Execute one game tick - calculate income, expenses, happiness, etc."""
        state = await self.get_or_create_game_state(session_id)
        
        if state.is_paused:
            return state
        
        # Calculate tax income
        tax_income = (state.population * state.tax_rate * 0.1 * random.uniform(0.8, 1.2))
        
        # Calculate expenses
        police_expense = state.police_budget * 0.01
        propaganda_expense = state.propaganda_budget * 0.01
        total_expenses = police_expense + propaganda_expense
        
        # Update treasury
        new_treasury = state.treasury + tax_income - total_expenses
        
        # Update happiness based on tax rate
        happiness_change = 0
        rebel_change = 0
        
        if state.tax_rate > 50:
            happiness_change = -1
            rebel_change = 2
        elif state.tax_rate < 20:
            happiness_change = 1
            rebel_change = -1
        
        # Propaganda effect
        if state.propaganda_budget > 15000:
            happiness_change += 1
            rebel_change -= 1
        
        # Police effect on rebels
        if state.police_budget > 25000:
            rebel_change -= 1
        
        # Update values
        new_happiness = max(0, min(100, state.public_happiness + happiness_change))
        new_rebels = max(0, min(100, state.rebel_count + rebel_change))
        
        # Random event generation (5% chance)
        if random.random() < 0.05:
            await self._generate_random_event(session_id, state)
        
        # Increment day every ~10 ticks (20 seconds)
        new_day = state.day
        if random.random() < 0.1:
            new_day += 1
        
        # Update database
        update_data = {
            'treasury': new_treasury,
            'public_happiness': new_happiness,
            'rebel_count': new_rebels,
            'day': new_day,
            'last_update': datetime.utcnow()
        }
        
        await self.db.game_states.update_one(
            {'session_id': session_id},
            {'$set': update_data}
        )
        
        return await self.get_or_create_game_state(session_id)

    async def _generate_random_event(self, session_id: str, state: GameState):
        """Generate a random game event"""
        event_data = random.choice(self.random_events)
        
        event = GameEvent(
            session_id=session_id,
            type=event_data['type'],
            title=event_data['title'],
            description=event_data['description'],
            impact=EventImpact(**event_data['impact'])
        )
        
        await self.db.events.insert_one(event.dict())
        
        # Apply event impact
        if event.impact.treasury != 0 or event.impact.public_happiness != 0 or event.impact.rebel_count != 0:
            update_data = {}
            if event.impact.treasury != 0:
                update_data['treasury'] = state.treasury + event.impact.treasury
            if event.impact.public_happiness != 0:
                new_happiness = max(0, min(100, state.public_happiness + event.impact.public_happiness))
                update_data['public_happiness'] = new_happiness
            if event.impact.rebel_count != 0:
                new_rebels = max(0, min(100, state.rebel_count + event.impact.rebel_count))
                update_data['rebel_count'] = new_rebels
            
            if update_data:
                await self.db.game_states.update_one(
                    {'session_id': session_id},
                    {'$set': update_data}
                )
        
        logger.info(f"Generated random event: {event.title} for session {session_id}")

    async def get_events(self, session_id: str, limit: int = 10) -> List[GameEvent]:
        """Get recent events for a session"""
        events = await self.db.events.find(
            {'session_id': session_id}
        ).sort('timestamp', -1).limit(limit).to_list(limit)
        
        return [GameEvent(**event) for event in events]

    async def get_buildings(self, session_id: str) -> List[Building]:
        """Get all buildings for a session"""
        buildings = await self.db.buildings.find(
            {'session_id': session_id}
        ).to_list(100)
        
        return [Building(**building) for building in buildings]

    async def upgrade_building(self, session_id: str, building_id: str) -> Dict:
        """Upgrade a building"""
        # Get building
        building_data = await self.db.buildings.find_one({
            'session_id': session_id,
            'building_id': building_id
        })
        
        if not building_data:
            raise ValueError("Building not found")
        
        building = Building(**building_data)
        
        # Check if can upgrade
        if building.level >= building.max_level:
            raise ValueError("Building already at max level")
        
        # Get game state
        state = await self.get_or_create_game_state(session_id)
        
        # Check treasury
        if state.treasury < building.upgrade_cost:
            raise ValueError("Insufficient funds")
        
        # Update building
        new_level = building.level + 1
        new_cost = building.upgrade_cost * 1.5
        
        await self.db.buildings.update_one(
            {'session_id': session_id, 'building_id': building_id},
            {'$set': {'level': new_level, 'upgrade_cost': new_cost}}
        )
        
        # Update treasury
        new_treasury = state.treasury - building.upgrade_cost
        await self.db.game_states.update_one(
            {'session_id': session_id},
            {'$set': {'treasury': new_treasury}}
        )
        
        # Create event
        upgrade_event = GameEvent(
            session_id=session_id,
            type='success',
            title=f'{building.name} Yükseltildi!',
            description=f'{building.name} seviye {new_level} oldu.',
            impact=EventImpact()
        )
        await self.db.events.insert_one(upgrade_event.dict())
        
        logger.info(f"Upgraded building {building_id} to level {new_level}")
        
        return {
            'building': building,
            'new_treasury': new_treasury
        }

    async def save_game(self, session_id: str, save_name: str) -> str:
        """Save game state"""
        state = await self.get_or_create_game_state(session_id)
        buildings = await self.get_buildings(session_id)
        events = await self.get_events(session_id, limit=50)
        
        game_save = GameSave(
            save_name=save_name,
            game_state=state.dict(),
            buildings=[b.dict() for b in buildings],
            events=[e.dict() for e in events]
        )
        
        await self.db.game_saves.insert_one(game_save.dict())
        
        logger.info(f"Saved game: {save_name} for session {session_id}")
        return game_save.id

    async def load_game(self, save_id: str) -> str:
        """Load game state and return new session ID"""
        save_data = await self.db.game_saves.find_one({'id': save_id})
        
        if not save_data:
            raise ValueError("Save not found")
        
        game_save = GameSave(**save_data)
        
        # Create new session
        new_session_id = str(uuid.uuid4())
        
        # Load game state
        game_state = GameState(**game_save.game_state)
        game_state.session_id = new_session_id
        await self.db.game_states.insert_one(game_state.dict())
        
        # Load buildings
        for building_data in game_save.buildings:
            building = Building(**building_data)
            building.session_id = new_session_id
            await self.db.buildings.insert_one(building.dict())
        
        logger.info(f"Loaded game save {save_id} into new session {new_session_id}")
        return new_session_id

    async def get_saves(self) -> List[GameSave]:
        """Get all saved games"""
        saves = await self.db.game_saves.find().sort('timestamp', -1).to_list(100)
        return [GameSave(**save) for save in saves]
