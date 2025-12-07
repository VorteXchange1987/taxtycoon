# 🎮 Türkiye Tax Tycoon - Backend Integration Contracts

## 1. API Contracts

### Game State Management
```
GET /api/game/state
Response: {
  treasury: number,
  taxRate: number,
  policeBudget: number,
  propagandaBudget: number,
  publicHappiness: number,
  rebelCount: number,
  population: number,
  day: number,
  isPaused: boolean,
  gameSpeed: number
}

POST /api/game/update-state
Body: { field: string, value: number }
Response: { success: boolean, newState: GameState }
```

### Events System
```
GET /api/game/events
Query: ?limit=10
Response: [{ id, type, title, description, timestamp, impact }]

POST /api/game/events
Body: { type, title, description, impact }
Response: { success: boolean, event: Event }
```

### Buildings
```
GET /api/game/buildings
Response: [{ id, name, type, position, level, maxLevel }]

POST /api/game/buildings/upgrade
Body: { buildingId: string }
Response: { success: boolean, building: Building, newTreasury: number }
```

### Save/Load System
```
POST /api/game/save
Body: { saveName: string, gameState: object }
Response: { success: boolean, saveId: string }

GET /api/game/saves
Response: [{ id, saveName, timestamp, preview: GameState }]

POST /api/game/load
Body: { saveId: string }
Response: { success: boolean, gameState: GameState }
```

## 2. Mock Data to Replace

### From mock.js:
- `mockGameData.initialState` → Backend API call to GET /api/game/state
- `MockGameStateManager.simulateUpdate()` → Real-time calculation in backend
- `mockGameData.events` → GET /api/game/events
- `mockGameData.buildings` → GET /api/game/buildings
- `mockGameData.upgrades` → GET /api/game/upgrades

### Frontend Changes Needed:
- Replace mock.js imports with API calls
- Use axios for HTTP requests
- Add loading states
- Add error handling
- Implement real-time updates (polling or WebSocket)

## 3. Backend Implementation Plan

### MongoDB Collections:

#### game_states
```javascript
{
  _id: ObjectId,
  sessionId: string,
  treasury: number,
  taxRate: number,
  policeBudget: number,
  propagandaBudget: number,
  publicHappiness: number,
  rebelCount: number,
  population: number,
  day: number,
  isPaused: boolean,
  gameSpeed: number,
  lastUpdate: datetime,
  createdAt: datetime
}
```

#### events
```javascript
{
  _id: ObjectId,
  sessionId: string,
  type: string,
  title: string,
  description: string,
  timestamp: datetime,
  impact: {
    publicHappiness: number,
    treasury: number,
    rebelCount: number
  }
}
```

#### buildings
```javascript
{
  _id: ObjectId,
  sessionId: string,
  buildingId: string,
  name: string,
  type: string,
  position: { x, y, z },
  level: number,
  maxLevel: number,
  upgradeCost: number
}
```

#### game_saves
```javascript
{
  _id: ObjectId,
  userId: string (optional),
  saveName: string,
  gameState: object,
  buildings: array,
  events: array,
  timestamp: datetime
}
```

### Business Logic:

#### Game State Updates:
- Tax rate changes affect public happiness (-1 per update if > 50%)
- Low tax rate increases happiness (+1 if < 20%)
- High propaganda budget increases happiness
- Police budget affects rebel suppression
- Treasury calculation: income (tax) - expenses (police + propaganda)
- Random events trigger based on game state
- Rebel count increases if happiness < 40%

#### Event Triggers:
- President speech (random, +5 happiness if propaganda high)
- Police strike (if police budget < 15000)
- Tax evasion detected (random, -10000 treasury)
- Power outage at palace (random, funny event)
- Market crisis (if tax rate > 70%)
- Riot in square (if rebel count > 50)

#### Upgrade System:
- Palace walls: cost 30000, reduces rebel threat
- State TV: cost 50000, propaganda +50% efficiency
- Riot shields: cost 25000, police +50% efficiency

## 4. Frontend & Backend Integration

### Step 1: Create API Service Layer
Create `/app/frontend/src/services/gameApi.js`:
- gameApi.getState()
- gameApi.updateState(field, value)
- gameApi.getEvents()
- gameApi.getBuildings()
- gameApi.saveGame(name)
- gameApi.loadGame(saveId)

### Step 2: Update GameEngine.js
- Remove MockGameStateManager
- Add API polling every 2 seconds
- Emit state updates from API responses
- Handle API errors gracefully

### Step 3: Update GameUI.jsx
- Add loading states during API calls
- Show error toasts on failures
- Implement optimistic updates for sliders

### Step 4: Update GamePage.jsx
- Initialize game with API call
- Handle session management
- Implement auto-save every 30 seconds

## 5. Real-time Game Loop

### Backend Game Loop:
- Runs every 2 seconds
- Calculates:
  - Tax income based on population and tax rate
  - Expenses (police + propaganda budgets)
  - Public happiness changes
  - Rebel count changes
  - Random event generation (5% chance per tick)
- Updates game_states collection
- Triggers new events

### Frontend Polling:
- Poll GET /api/game/state every 2 seconds
- Update UI reactively
- Show notifications for new events

## 6. Integration Checklist

Backend Tasks:
- [ ] Create MongoDB models (game_states, events, buildings, game_saves)
- [ ] Implement game state endpoints
- [ ] Implement events endpoints
- [ ] Implement buildings/upgrade endpoints
- [ ] Implement save/load endpoints
- [ ] Create game loop logic
- [ ] Add random event generator
- [ ] Add business logic calculations

Frontend Tasks:
- [ ] Create gameApi.js service
- [ ] Remove mock.js dependency
- [ ] Update GameEngine to use API
- [ ] Update GamePage to use API
- [ ] Add loading states
- [ ] Add error handling
- [ ] Implement session management
- [ ] Add auto-save feature

Testing:
- [ ] Test all API endpoints
- [ ] Test game loop calculations
- [ ] Test event generation
- [ ] Test save/load functionality
- [ ] Test frontend integration
- [ ] Test real-time updates
- [ ] Test error scenarios

## Notes:
- Session management: Use localStorage to store sessionId
- Auto-save: Every 30 seconds or on major actions
- Random events: 5% chance every game tick (2 seconds)
- Game speed: Multiplier for game loop (1x, 2x, 3x)
- Pause: Stop game loop when isPaused = true
