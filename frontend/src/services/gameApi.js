import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api/game`;

class GameAPI {
  constructor() {
    this.sessionId = this.getOrCreateSessionId();
  }

  getOrCreateSessionId() {
    let sessionId = localStorage.getItem('gameSessionId');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('gameSessionId', sessionId);
    }
    return sessionId;
  }

  async createNewSession() {
    try {
      const response = await axios.post(`${API}/new-session`);
      if (response.data.success) {
        this.sessionId = response.data.sessionId;
        localStorage.setItem('gameSessionId', this.sessionId);
        return response.data;
      }
    } catch (error) {
      console.error('Error creating new session:', error);
      throw error;
    }
  }

  async getState() {
    try {
      const response = await axios.get(`${API}/state`, {
        params: { session_id: this.sessionId }
      });
      return response.data;
    } catch (error) {
      console.error('Error getting game state:', error);
      throw error;
    }
  }

  async updateState(field, value) {
    try {
      const response = await axios.post(
        `${API}/update-state`,
        { field, value },
        { params: { session_id: this.sessionId } }
      );
      return response.data;
    } catch (error) {
      console.error('Error updating game state:', error);
      throw error;
    }
  }

  async gameTick() {
    try {
      const response = await axios.post(
        `${API}/tick`,
        {},
        { params: { session_id: this.sessionId } }
      );
      return response.data;
    } catch (error) {
      console.error('Error in game tick:', error);
      throw error;
    }
  }

  async getEvents(limit = 10) {
    try {
      const response = await axios.get(`${API}/events`, {
        params: { session_id: this.sessionId, limit }
      });
      return response.data;
    } catch (error) {
      console.error('Error getting events:', error);
      throw error;
    }
  }

  async createEvent(type, title, description, impact = null) {
    try {
      const response = await axios.post(
        `${API}/events`,
        { type, title, description, impact },
        { params: { session_id: this.sessionId } }
      );
      return response.data;
    } catch (error) {
      console.error('Error creating event:', error);
      throw error;
    }
  }

  async getBuildings() {
    try {
      const response = await axios.get(`${API}/buildings`, {
        params: { session_id: this.sessionId }
      });
      return response.data;
    } catch (error) {
      console.error('Error getting buildings:', error);
      throw error;
    }
  }

  async upgradeBuilding(buildingId) {
    try {
      const response = await axios.post(
        `${API}/buildings/upgrade`,
        { building_id: buildingId },
        { params: { session_id: this.sessionId } }
      );
      return response.data;
    } catch (error) {
      console.error('Error upgrading building:', error);
      throw error;
    }
  }

  async saveGame(saveName) {
    try {
      const response = await axios.post(`${API}/save`, {
        save_name: saveName,
        session_id: this.sessionId
      });
      return response.data;
    } catch (error) {
      console.error('Error saving game:', error);
      throw error;
    }
  }

  async getSaves() {
    try {
      const response = await axios.get(`${API}/saves`);
      return response.data;
    } catch (error) {
      console.error('Error getting saves:', error);
      throw error;
    }
  }

  async loadGame(saveId) {
    try {
      const response = await axios.post(`${API}/load`, {
        save_id: saveId
      });
      if (response.data.success) {
        this.sessionId = response.data.sessionId;
        localStorage.setItem('gameSessionId', this.sessionId);
      }
      return response.data;
    } catch (error) {
      console.error('Error loading game:', error);
      throw error;
    }
  }
}

export default new GameAPI();
