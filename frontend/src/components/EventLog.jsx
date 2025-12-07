import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Newspaper, AlertCircle, TrendingUp, Info } from 'lucide-react';
import gameApi from '../services/gameApi';
import './EventLog.css';

const EventLog = () => {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    // Fetch initial events
    const fetchEvents = async () => {
      try {
        const eventsData = await gameApi.getEvents(10);
        setEvents(eventsData);
      } catch (error) {
        console.error('Error fetching events:', error);
      }
    };

    fetchEvents();

    // Poll for new events every 5 seconds
    const interval = setInterval(async () => {
      try {
        const eventsData = await gameApi.getEvents(10);
        setEvents(eventsData);
      } catch (error) {
        console.error('Error fetching events:', error);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const getEventIcon = (eventType) => {
    switch (eventType) {
      case 'news':
        return <Newspaper className="event-icon news" />;
      case 'warning':
        return <AlertCircle className="event-icon alert" />;
      case 'success':
        return <TrendingUp className="event-icon success" />;
      default:
        return <Info className="event-icon info" />;
    }
  };

  const getEventBadge = (type) => {
    const badges = {
      news: { text: 'HABER', variant: 'default' },
      warning: { text: 'UYARI', variant: 'destructive' },
      success: { text: 'BAŞARI', variant: 'success' },
      info: { text: 'BİLGİ', variant: 'secondary' },
    };
    return badges[type] || badges.info;
  };

  const formatTime = (timestamp) => {
    const now = Date.now();
    const diff = Math.floor((now - timestamp) / 1000);
    
    if (diff < 60) return 'Şimdi';
    if (diff < 3600) return `${Math.floor(diff / 60)} dakika önce`;
    return `${Math.floor(diff / 3600)} saat önce`;
  };

  return (
    <Card className="event-log-card">
      <CardHeader>
        <CardTitle className="panel-title">
          <Newspaper className="title-icon" />
          Olaylar & Haberler
        </CardTitle>
      </CardHeader>
      <CardContent className="event-log-content">
        <ScrollArea className="event-scroll-area">
          {events.map(event => (
            <div key={event.id} className="event-item">
              <div className="event-header">
                {getEventIcon(event.icon)}
                <div className="event-info">
                  <div className="event-title-row">
                    <span className="event-title">{event.title}</span>
                    <Badge variant={getEventBadge(event.type).variant} className="event-badge">
                      {getEventBadge(event.type).text}
                    </Badge>
                  </div>
                  <p className="event-description">{event.description}</p>
                  <span className="event-time">{formatTime(event.timestamp)}</span>
                </div>
              </div>
            </div>
          ))}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default EventLog;
