import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { VoiceService } from '../services/voice.service';

function VoiceCall({ status, remoteStream, onEnd }) {
  const audioRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (audioRef.current && remoteStream) {
      audioRef.current.srcObject = remoteStream;
      audioRef.current.play().catch(console.error);
    }
  }, [remoteStream]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className="ios-glass"
      style={{
        position: 'fixed',
        bottom: '20px',
        left: '20px',
        right: '20px',
        padding: '30px',
        borderRadius: '30px',
        textAlign: 'center',
        zIndex: 1000,
        boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
      }}
    >
      <audio ref={audioRef} autoPlay style={{ display: 'none' }} />
      
      <div style={{ marginBottom: '20px' }}>
        <motion.div 
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          style={{ 
            width: '80px', 
            height: '80px', 
            borderRadius: '50%', 
            background: 'var(--system-blue)', 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            margin: '0 auto 15px',
            color: 'white'
          }}
        >
          <Phone size={32} />
        </motion.div>
        <h2 style={{ fontSize: '20px', fontWeight: '700' }}>Voice Call</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{status}</p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '30px' }}>
        <button 
          onClick={() => {
            const nextMutedState = !isMuted;
            VoiceService.setMuted(nextMutedState);
            setIsMuted(nextMutedState);
          }}
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            border: 'none',
            background: isMuted ? 'var(--system-gray)' : 'rgba(255,255,255,0.1)',
            color: 'white',
            cursor: 'pointer'
          }}
        >
          {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
        </button>
        
        <button 
          onClick={onEnd}
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            border: 'none',
            background: 'var(--system-red)',
            color: 'white',
            cursor: 'pointer'
          }}
        >
          <PhoneOff size={24} />
        </button>
      </div>
    </motion.div>
  );
}

export default VoiceCall;
