import React, { useEffect, useRef, useState } from 'react';
import GameEngineV2 from '../game/GameEngineV2';
import GameUI from '../components/GameUI';
import gameApi from '../services/gameApi';
import './GamePage.css';

const GamePage = () => {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [gameState, setGameState] = useState({
    treasury: 50000,
    tax_rate: 30,
    police_budget: 20000,
    propaganda_budget: 10000,
    public_happiness: 60,
    rebel_count: 0,
    population: 1000,
    day: 1,
    is_paused: false,
    game_speed: 1,
  });

  useEffect(() => {
    if (!canvasRef.current) return;

    let engine;

    const initGame = async () => {
      try {
        // Initialize game engine
        engine = new GameEngineV2(canvasRef.current);
        engineRef.current = engine;

        // Load game assets and setup scene
        await engine.init();
        
        // Get initial game state from backend
        const initialState = await gameApi.getState();
        setGameState(initialState);
        
        setLoading(false);
        engine.start();

        // Listen to game state updates
        engine.on('stateUpdate', (newState) => {
          setGameState(newState);
        });
      } catch (error) {
        console.error('Error initializing game:', error);
        setLoading(false);
      }
    };

    initGame();

    // Cleanup
    return () => {
      if (engine) {
        engine.destroy();
      }
    };
  }, []);

  const handleTaxRateChange = (newRate) => {
    setGameState(prev => ({ ...prev, tax_rate: newRate }));
    engineRef.current?.updateTaxRate(newRate);
  };

  const handlePoliceBudgetChange = (newBudget) => {
    setGameState(prev => ({ ...prev, police_budget: newBudget }));
    engineRef.current?.updatePoliceBudget(newBudget);
  };

  const handlePropagandaBudgetChange = (newBudget) => {
    setGameState(prev => ({ ...prev, propaganda_budget: newBudget }));
    engineRef.current?.updatePropagandaBudget(newBudget);
  };

  return (
    <div className="game-container">
      {loading && (
        <div className="loading-screen">
          <div className="loading-spinner"></div>
          <div className="loading-text">Oyun Yükleniyor...</div>
        </div>
      )}
      
      <canvas ref={canvasRef} id="game-canvas" />
      
      <GameUI 
        gameState={{
          treasury: gameState.treasury,
          taxRate: gameState.tax_rate,
          policeBudget: gameState.police_budget,
          propagandaBudget: gameState.propaganda_budget,
          publicHappiness: gameState.public_happiness,
          rebelCount: gameState.rebel_count,
          population: gameState.population,
          day: gameState.day
        }}
        onTaxRateChange={handleTaxRateChange}
        onPoliceBudgetChange={handlePoliceBudgetChange}
        onPropagandaBudgetChange={handlePropagandaBudgetChange}
      />
    </div>
  );
};

export default GamePage;
