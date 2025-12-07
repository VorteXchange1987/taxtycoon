import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { 
  Coins, 
  TrendingUp, 
  Shield, 
  Radio, 
  Users, 
  AlertTriangle,
  Pause,
  Play,
  FastForward,
  Settings,
  Crown
} from 'lucide-react';
import EventLog from './EventLog';
import './GameUI.css';

const GameUI = ({ 
  gameState, 
  onTaxRateChange, 
  onPoliceBudgetChange, 
  onPropagandaBudgetChange 
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getHappinessColor = (happiness) => {
    if (happiness > 70) return 'text-green-500';
    if (happiness > 40) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getRebelThreatLevel = (rebelCount) => {
    if (rebelCount > 70) return { text: 'KRİTİK', color: 'bg-red-500' };
    if (rebelCount > 40) return { text: 'YÜKSEK', color: 'bg-orange-500' };
    if (rebelCount > 10) return { text: 'ORTA', color: 'bg-yellow-500' };
    return { text: 'DÜŞÜK', color: 'bg-green-500' };
  };

  const threat = getRebelThreatLevel(gameState.rebelCount);

  return (
    <div className="game-ui-overlay">
      {/* Top Status Bar */}
      <div className="top-bar">
        <Card className="status-card treasury-card">
          <CardContent className="status-content">
            <Coins className="status-icon" />
            <div>
              <div className="status-label">Hazine</div>
              <div className="status-value">{formatMoney(gameState.treasury)}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="status-card">
          <CardContent className="status-content">
            <Users className="status-icon" />
            <div>
              <div className="status-label">Nüfus</div>
              <div className="status-value">{gameState.population.toLocaleString('tr-TR')}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="status-card">
          <CardContent className="status-content">
            <Crown className="status-icon" />
            <div>
              <div className="status-label">Gün</div>
              <div className="status-value">{gameState.day}</div>
            </div>
          </CardContent>
        </Card>

        <div className="game-controls">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => setIsPaused(!isPaused)}
            className="control-btn"
          >
            {isPaused ? <Play className="icon" /> : <Pause className="icon" />}
          </Button>
          <Button variant="outline" size="icon" className="control-btn">
            <FastForward className="icon" />
          </Button>
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => setShowSettings(!showSettings)}
            className="control-btn"
          >
            <Settings className="icon" />
          </Button>
        </div>
      </div>

      {/* Left Panel - Management */}
      <div className="left-panel">
        <Card className="panel-card">
          <CardHeader>
            <CardTitle className="panel-title">
              <TrendingUp className="title-icon" />
              Vergi Yönetimi
            </CardTitle>
          </CardHeader>
          <CardContent className="panel-content">
            <div className="slider-group">
              <div className="slider-header">
                <span>Vergi Oranı</span>
                <Badge variant="secondary">%{gameState.taxRate}</Badge>
              </div>
              <Slider
                value={[gameState.taxRate]}
                onValueChange={(value) => onTaxRateChange(value[0])}
                min={0}
                max={90}
                step={5}
                className="slider"
              />
              <div className="slider-labels">
                <span>%0</span>
                <span>%90</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="panel-card">
          <CardHeader>
            <CardTitle className="panel-title">
              <Shield className="title-icon" />
              Polis Bütçesi
            </CardTitle>
          </CardHeader>
          <CardContent className="panel-content">
            <div className="slider-group">
              <div className="slider-header">
                <span>Aylık Bütçe</span>
                <Badge variant="secondary">{formatMoney(gameState.policeBudget)}</Badge>
              </div>
              <Slider
                value={[gameState.policeBudget]}
                onValueChange={(value) => onPoliceBudgetChange(value[0])}
                min={5000}
                max={50000}
                step={1000}
                className="slider"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="panel-card">
          <CardHeader>
            <CardTitle className="panel-title">
              <Radio className="title-icon" />
              Propaganda Bütçesi
            </CardTitle>
          </CardHeader>
          <CardContent className="panel-content">
            <div className="slider-group">
              <div className="slider-header">
                <span>Aylık Bütçe</span>
                <Badge variant="secondary">{formatMoney(gameState.propagandaBudget)}</Badge>
              </div>
              <Slider
                value={[gameState.propagandaBudget]}
                onValueChange={(value) => onPropagandaBudgetChange(value[0])}
                min={5000}
                max={50000}
                step={1000}
                className="slider"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Status */}
      <div className="right-panel">
        <Card className="panel-card status-panel">
          <CardHeader>
            <CardTitle className="panel-title">Durum Raporu</CardTitle>
          </CardHeader>
          <CardContent className="panel-content">
            <div className="status-item">
              <div className="status-row">
                <span className="status-text">Halk Mutluluğu</span>
                <span className={`status-percentage ${getHappinessColor(gameState.publicHappiness)}`}>
                  %{gameState.publicHappiness}
                </span>
              </div>
              <Progress value={gameState.publicHappiness} className="status-progress" />
            </div>

            <div className="status-item">
              <div className="status-row">
                <span className="status-text">İsyan Tehdidi</span>
                <Badge className={`threat-badge ${threat.color}`}>{threat.text}</Badge>
              </div>
              <Progress value={gameState.rebelCount} className="status-progress danger" />
            </div>

            {gameState.rebelCount > 30 && (
              <div className="warning-box">
                <AlertTriangle className="warning-icon" />
                <div>
                  <div className="warning-title">DİKKAT!</div>
                  <div className="warning-text">
                    İsyan riski yükseliyor! Vergi oranını düşürün veya propaganda bütçesini artırın.
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <EventLog />
      </div>
    </div>
  );
};

export default GameUI;
