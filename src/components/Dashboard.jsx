import React, { useState } from 'react';
import { Plus, MessageCircle, Settings, Users } from 'lucide-react';

function Dashboard({ identity, onSelectRoom, onOpenSettings }) {
  const [showJoin, setShowJoin] = useState(false);
  const [roomName, setRoomName] = useState('');

  // Local state for "recents" - in a real app these would come from StorageService
  const [recents] = useState([
    { id: 'global', name: 'Global Channel', type: 'group' },
    { id: 'dev-chat', name: 'Developers', type: 'group' }
  ]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomName) {
      onSelectRoom(roomName);
    }
  };

  return (
    <div className="dashboard-ctrl" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header className="ios-glass" style={{ padding: '40px 20px 20px', sticky: 'top', zIndex: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800' }}>Messages</h1>
          <button 
            onClick={() => setShowJoin(!showJoin)}
            style={{ border: 'none', background: 'var(--bg-secondary)', padding: '8px', borderRadius: '50%', cursor: 'pointer' }}
          >
            <Plus size={24} color="var(--system-blue)" />
          </button>
        </div>
      </header>

      <main style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
        {showJoin && (
          <form onSubmit={handleJoin} className="ios-card" style={{ marginBottom: '20px', animation: 'slideDown 0.3s' }}>
            <h3 style={{ marginBottom: '10px' }}>Join or Create Room</h3>
            <input 
              type="text" 
              placeholder="Room ID (e.g. project-x)" 
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid var(--system-gray)',
                marginBottom: '10px'
              }}
            />
            <button type="submit" className="ios-btn-primary" style={{ width: '100%' }}>Go</button>
          </form>
        )}

        <div className="recent-list">
          <h2 style={{ fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '15px' }}>Channels & Groups</h2>
          {recents.map(room => (
            <div 
              key={room.id} 
              className="ios-card" 
              onClick={() => onSelectRoom(room.id)}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '15px', 
                marginBottom: '12px', 
                cursor: 'pointer',
                transition: 'transform 0.1s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              <div style={{ 
                width: '50px', 
                height: '50px', 
                borderRadius: '15px', 
                background: 'var(--system-blue)', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center',
                color: 'white'
              }}>
                <Users size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '17px', fontWeight: '600' }}>{room.name}</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Serverless P2P Group</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      <nav className="ios-glass" style={{ display: 'flex', justifyContent: 'space-around', padding: '15px 10px 30px' }}>
        <div style={{ textAlign: 'center', color: 'var(--system-blue)', cursor: 'pointer' }} onClick={() => onOpenSettings()}>
          <MessageCircle size={24} />
          <div style={{ fontSize: '10px' }}>Chats</div>
        </div>
        <div style={{ textAlign: 'center', color: 'var(--system-gray)', cursor: 'pointer' }} onClick={onOpenSettings}>
          <Settings size={24} />
          <div style={{ fontSize: '10px' }}>Settings</div>
        </div>
      </nav>
    </div>
  );
}

export default Dashboard;
