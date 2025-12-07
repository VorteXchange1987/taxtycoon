import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Play, Settings, Info } from 'lucide-react';
import './MainMenu.css';

const MainMenu = () => {
  const navigate = useNavigate();

  return (
    <div className="main-menu">
      <div className="menu-background"></div>
      <div className="menu-content">
        <div className="game-title">
          <h1 className="title-text">TÜRKİYE</h1>
          <h2 className="subtitle-text">TAX TYCOON</h2>
          <p className="tagline">Vergi Topla, İsyanları Bastır, İktidarı Koru!</p>
        </div>

        <div className="menu-buttons">
          <Button 
            onClick={() => navigate('/game')}
            className="menu-btn play-btn"
            size="lg"
          >
            <Play className="btn-icon" />
            Oyuna Başla
          </Button>
          
          <Button 
            variant="outline"
            className="menu-btn"
            size="lg"
          >
            <Settings className="btn-icon" />
            Ayarlar
          </Button>
          
          <Button 
            variant="outline"
            className="menu-btn"
            size="lg"
          >
            <Info className="btn-icon" />
            Nasıl Oynanır?
          </Button>
        </div>

        <div className="menu-footer">
          <p>v1.0.0 Alpha | Absürt Politik Simülasyon</p>
        </div>
      </div>
    </div>
  );
};

export default MainMenu;
