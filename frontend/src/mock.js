// Mock game data for frontend-only implementation
// This will be replaced with actual backend API calls later

export const mockGameData = {
  initialState: {
    treasury: 50000,
    taxRate: 30,
    policeBudget: 20000,
    propagandaBudget: 10000,
    publicHappiness: 60,
    rebelCount: 0,
    population: 1000,
    day: 1,
    isPaused: false,
    gameSpeed: 1,
  },

  buildings: [
    {
      id: 'palace',
      name: 'Saray',
      type: 'palace',
      position: { x: 0, y: 0, z: 0 },
      level: 1,
      maxLevel: 5,
    },
    {
      id: 'tax-office',
      name: 'Vergi Dairesi',
      type: 'taxOffice',
      position: { x: -30, y: 0, z: 20 },
      level: 1,
      maxLevel: 3,
    },
    {
      id: 'police-station',
      name: 'Polis Karakolu',
      type: 'policeStation',
      position: { x: 30, y: 0, z: 20 },
      level: 1,
      maxLevel: 3,
    },
    {
      id: 'square',
      name: 'Halk Meydanı',
      type: 'square',
      position: { x: 0, y: 0, z: 40 },
      level: 1,
      maxLevel: 1,
    },
  ],

  npcs: [
    { id: 1, type: 'citizen', position: { x: -10, y: 0, z: 15 }, state: 'walking' },
    { id: 2, type: 'citizen', position: { x: 10, y: 0, z: 15 }, state: 'walking' },
    { id: 3, type: 'taxCollector', position: { x: -30, y: 0, z: 20 }, state: 'working' },
    { id: 4, type: 'police', position: { x: 30, y: 0, z: 20 }, state: 'patrol' },
    { id: 5, type: 'president', position: { x: 0, y: 0, z: -5 }, state: 'idle' },
  ],

  events: [
    {
      id: 1,
      type: 'news',
      title: 'Başkan Televizyona Çıktı',
      description: '"Vergiler sadece zenginlere ödenecek" dedi, herkes şaşkın!',
      timestamp: Date.now(),
      impact: { publicHappiness: 5 },
    },
  ],

  upgrades: [
    {
      id: 'palace_wall',
      name: 'Saray Duvarı Güçlendirme',
      cost: 30000,
      unlocked: true,
      purchased: false,
    },
    {
      id: 'propaganda_tv',
      name: 'Devlet TV Kanalı',
      cost: 50000,
      unlocked: true,
      purchased: false,
    },
    {
      id: 'riot_shields',
      name: 'Modern Polis Kalkanları',
      cost: 25000,
      unlocked: true,
      purchased: false,
    },
  ],
};

// Simulate game state updates
export class MockGameStateManager {
  constructor(initialState) {
    this.state = { ...initialState };
    this.listeners = [];
    this.updateInterval = null;
  }

  start() {
    this.updateInterval = setInterval(() => {
      this.simulateUpdate();
    }, 2000);
  }

  stop() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
  }

  simulateUpdate() {
    // Simulate tax collection
    const taxIncome = Math.floor(
      (this.state.population * this.state.taxRate * 0.1 * Math.random())
    );
    
    // Simulate expenses
    const expenses = this.state.policeBudget * 0.01 + this.state.propagandaBudget * 0.01;
    
    // Update treasury
    this.state.treasury += taxIncome - expenses;
    
    // Update happiness based on tax rate
    if (this.state.taxRate > 50) {
      this.state.publicHappiness = Math.max(0, this.state.publicHappiness - 1);
      this.state.rebelCount = Math.min(100, this.state.rebelCount + 2);
    } else if (this.state.taxRate < 20) {
      this.state.publicHappiness = Math.min(100, this.state.publicHappiness + 1);
      this.state.rebelCount = Math.max(0, this.state.rebelCount - 1);
    }
    
    // Propaganda effect
    if (this.state.propagandaBudget > 15000) {
      this.state.publicHappiness = Math.min(100, this.state.publicHappiness + 1);
    }
    
    // Notify listeners
    this.notifyListeners();
  }

  updateTaxRate(newRate) {
    this.state.taxRate = newRate;
    this.notifyListeners();
  }

  updatePoliceBudget(newBudget) {
    this.state.policeBudget = newBudget;
    this.notifyListeners();
  }

  updatePropagandaBudget(newBudget) {
    this.state.propagandaBudget = newBudget;
    this.notifyListeners();
  }

  subscribe(listener) {
    this.listeners.push(listener);
  }

  notifyListeners() {
    this.listeners.forEach(listener => listener({ ...this.state }));
  }

  getState() {
    return { ...this.state };
  }
}
