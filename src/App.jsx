import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useIdentity } from './hooks/useIdentity';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import ChatRoom from './components/ChatRoom';
import Settings from './components/Settings';

function App() {
  const { identity, loading, error, createIdentity } = useIdentity();
  const [activeRoom, setActiveRoom] = useState(null);
  const [view, setView] = useState('dashboard'); // 'dashboard' or 'settings'

  if (loading) {
    return (
      <div className="loading-screen" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', gap: '20px' }}>
        <div className="spinner"></div>
        <p style={{ color: 'var(--text-secondary)' }}>Securely Loading NullComms...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', padding: '20px', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--system-red)', marginBottom: '10px' }}>Initialization Error</h2>
        <p style={{ marginBottom: '20px' }}>{error}</p>
        <button onClick={() => window.location.reload()} className="ios-btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <div className="app-container">
      <AnimatePresence mode="wait">
        {!identity ? (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Onboarding onComplete={createIdentity} />
          </motion.div>
        ) : !activeRoom ? (
          <motion.div
            key={view}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ height: '100%' }}
          >
            {view === 'dashboard' ? (
              <Dashboard 
                identity={identity} 
                onSelectRoom={setActiveRoom}
                onOpenSettings={() => setView('settings')}
              />
            ) : (
              <Settings 
                identity={identity} 
                onBack={() => setView('dashboard')}
                onLogout={() => window.location.reload()}
              />
            )}
          </motion.div>
        ) : (
          <motion.div
            key="chatroom"
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 20, opacity: 0 }}
          >
            <ChatRoom 
              identity={identity} 
              roomId={activeRoom} 
              onBack={() => setActiveRoom(null)} 
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
