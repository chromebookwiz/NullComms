import React, { useEffect, useState } from 'react';
import { Plus, MessageCircle, Settings, Users } from 'lucide-react';
import { StorageService } from '../services/storage.service';

function Dashboard({ identity, onSelectRoom, onOpenSettings }) {
  const [showJoin, setShowJoin] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [recents, setRecents] = useState([
    { id: 'global', name: 'Global Channel', type: 'group' },
    { id: 'dev-chat', name: 'Developers', type: 'group' }
  ]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecentRooms() {
      const savedRooms = await StorageService.getRecentRooms();

      if (cancelled || !savedRooms.length) {
        return;
      }

      const mergedRooms = [...savedRooms, ...recents].filter((room, index, allRooms) => {
        return allRooms.findIndex((candidate) => candidate.id === room.id) === index;
      });

      setRecents(mergedRooms);
    }

    loadRecentRooms();

    return () => {
      cancelled = true;
    };
  }, []);

  const openRoom = async (room) => {
    await StorageService.saveRecentRoom(room);
    setRecents((currentRooms) => {
      const dedupedRooms = [room, ...currentRooms.filter((currentRoom) => currentRoom.id !== room.id)];
      return dedupedRooms.slice(0, 8);
    });
    onSelectRoom(room.id);
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const normalizedRoomName = roomName.trim().toLowerCase().replace(/\s+/g, '-');

    if (normalizedRoomName) {
      await openRoom({ id: normalizedRoomName, name: normalizedRoomName, type: 'group' });
      setRoomName('');
      setShowJoin(false);
    }
  };

  return (
    <div className="dashboard-ctrl" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header className="ios-glass" style={{ padding: '40px 20px 20px', sticky: 'top', zIndex: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '800' }}>Messages</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Signed in as {identity.username}</p>
          </div>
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
              onClick={() => openRoom(room)}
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
        <div style={{ textAlign: 'center', color: 'var(--system-blue)', cursor: 'pointer' }}>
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
