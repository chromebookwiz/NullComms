import React, { useEffect, useState } from 'react';
import { Plus, MessageCircle, Search, Settings, UserRound, Users } from 'lucide-react';
import { P2PService } from '../services/p2p.service';
import { StorageService } from '../services/storage.service';

function Dashboard({ identity, onSelectRoom, onOpenSettings }) {
  const [showJoin, setShowJoin] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [identityQuery, setIdentityQuery] = useState('');
  const [directory, setDirectory] = useState([]);
  const hasRelay = P2PService.hasConfiguredPeers();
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

  useEffect(() => {
    P2PService.watchUsers((userRecord) => {
      if (userRecord.username === identity.username) {
        return;
      }

      setDirectory((currentUsers) => {
        const nextUsers = [userRecord, ...currentUsers.filter((user) => user.username !== userRecord.username)];
        return nextUsers.sort((leftUser, rightUser) => {
          const leftSeen = leftUser.lastSeen || 0;
          const rightSeen = rightUser.lastSeen || 0;

          if (rightSeen !== leftSeen) {
            return rightSeen - leftSeen;
          }

          return leftUser.username.localeCompare(rightUser.username);
        });
      });
    });
  }, [identity.username]);

  const openRoom = async (room) => {
    await StorageService.saveRecentRoom(room);
    setRecents((currentRooms) => {
      const dedupedRooms = [room, ...currentRooms.filter((currentRoom) => currentRoom.id !== room.id)];
      return dedupedRooms.slice(0, 8);
    });
    onSelectRoom(room.id);
  };

  const openDirectMessage = async (peer) => {
    const room = {
      id: P2PService.getDirectRoomId(identity.username, peer.username),
      name: `@${peer.username}`,
      type: 'direct',
      peerUsername: peer.username,
    };

    await openRoom(room);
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

  const filteredDirectory = directory.filter((user) => {
    const query = identityQuery.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return user.username.toLowerCase().includes(query);
  });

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
        <div
          className="ios-card"
          style={{
            marginBottom: '20px',
            border: `1px solid ${hasRelay ? 'rgba(52, 199, 89, 0.25)' : 'rgba(255, 159, 10, 0.25)'}`,
            background: hasRelay ? 'rgba(52, 199, 89, 0.08)' : 'rgba(255, 159, 10, 0.08)'
          }}
        >
          <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '4px' }}>
            {hasRelay ? 'Network ready for discovery' : 'Network relay not configured'}
          </p>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            {hasRelay
              ? 'Anyone on the same relay can create an identity, appear in the directory, and message other users.'
              : 'Visitors can still create a local identity, but cross-browser discovery and messaging will not work until VITE_GUN_PEERS points to a shared relay.'}
          </p>
        </div>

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
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {room.type === 'direct' ? 'Direct identity chat' : 'Serverless P2P Group'}
                </p>
              </div>
            </div>
          ))}
        </div>

        <section style={{ marginTop: '28px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '15px' }}>Identity Directory</h2>
          <div className="ios-card" style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Search size={18} color="var(--system-gray)" />
            <input
              type="text"
              value={identityQuery}
              onChange={(e) => setIdentityQuery(e.target.value)}
              placeholder="Scan for usernames"
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                fontSize: '15px'
              }}
            />
          </div>
          {filteredDirectory.length ? filteredDirectory.map((user) => (
            <div
              key={user.username}
              className="ios-card"
              onClick={() => openDirectMessage(user)}
              style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '12px', cursor: 'pointer' }}
            >
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: 'var(--bg-primary)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                color: 'var(--system-blue)',
                border: '1px solid var(--glass-border)'
              }}>
                <UserRound size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600' }}>@{user.username}</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {user.lastSeen ? `Seen ${new Date(user.lastSeen).toLocaleString()}` : 'Identity discovered'}
                </p>
              </div>
              <button className="ios-btn-primary" type="button" style={{ padding: '8px 14px' }}>
                Message
              </button>
            </div>
          )) : (
            <div className="ios-card" style={{ color: 'var(--text-secondary)' }}>
              No other identities discovered yet. Once other users connect through the configured relay, they will appear here.
            </div>
          )}
        </section>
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
