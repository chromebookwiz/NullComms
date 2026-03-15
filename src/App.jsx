import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useIdentity } from './hooks/useIdentity';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import ChatRoom from './components/ChatRoom';
import Settings from './components/Settings';
import VoiceCall from './components/VoiceCall';
import { P2PService } from './services/p2p.service';
import { VoiceService } from './services/voice.service';

function App() {
  const { identity, loading, error, createIdentity, restoreIdentity, reserveIdentity, clearIdentity, deleteIdentity } = useIdentity();
  const [activeRoom, setActiveRoom] = useState(null);
  const [view, setView] = useState('dashboard'); // 'dashboard' or 'settings'
  
  // Call state
  const [isCalling, setIsCalling] = useState(false);
  const [callStatus, setCallStatus] = useState('');
  const [remoteStream, setRemoteStream] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem('theme');

    if (storedTheme) {
      document.documentElement.setAttribute('data-theme', storedTheme);
    }
  }, []);

  // Listen for incoming calls
  useEffect(() => {
    if (!identity || !activeRoom) return undefined;

    const unsubscribe = P2PService.listenSignals(activeRoom, (data) => {
      const isIncomingOffer = data.type === 'offer';
      const isForMe = !data.target || data.target === identity.username;
      const isFromSomeoneElse = data.sender && data.sender !== identity.username;

      if (isIncomingOffer && isForMe && isFromSomeoneElse) {
        setIncomingCall(data);
      }
    });

    return () => {
      unsubscribe?.();
    };
  }, [identity, activeRoom]);

  const handleStartCall = async () => {
    try {
      setIsCalling(true);
      setCallStatus('Connecting...');
      await VoiceService.startCall(
        activeRoom,
        identity.username,
        setRemoteStream,
        () => setIsCalling(false),
      );
    } catch (callError) {
      setCallStatus('Call failed');
      setIsCalling(false);
      setRemoteStream(null);
      window.alert(callError.message || 'Unable to start the voice call.');
    }
  };

  const handleAcceptCall = async () => {
    try {
      setIsCalling(true);
      setCallStatus('Connected');
      await VoiceService.acceptCall(
        activeRoom,
        identity.username,
        incomingCall,
        setRemoteStream,
        () => setIsCalling(false),
      );
      setIncomingCall(null);
    } catch (callError) {
      setCallStatus('Call failed');
      setIsCalling(false);
      setRemoteStream(null);
      window.alert(callError.message || 'Unable to accept the voice call.');
    }
  };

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
            <Onboarding onComplete={createIdentity} onRestore={restoreIdentity} />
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
                onReserve={reserveIdentity}
                onLogout={clearIdentity}
                onDeleteAccount={deleteIdentity}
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
              onStartCall={handleStartCall}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {incomingCall && !isCalling && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="ios-glass"
            style={{ position: 'fixed', bottom: '20px', left: '20px', right: '20px', padding: '20px', borderRadius: '20px', zIndex: 1000, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <p style={{ fontWeight: 'bold' }}>Incoming Call from {incomingCall.sender}</p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => setIncomingCall(null)}
                className="ios-btn-primary" 
                style={{ background: 'var(--system-red)' }}
              >
                Decline
              </button>
              <button 
                onClick={handleAcceptCall}
                className="ios-btn-primary" 
                style={{ background: 'var(--system-green)' }}
              >
                Accept
              </button>
            </div>
          </motion.div>
        )}

        {isCalling && (
          <VoiceCall 
            status={callStatus}
            remoteStream={remoteStream}
            onEnd={() => {
              VoiceService.endCall();
              setIsCalling(false);
              setCallStatus('');
              setRemoteStream(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
