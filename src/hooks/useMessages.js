import { useState, useEffect } from 'react';
import { P2PService } from '../services/p2p.service';
import { PGPService } from '../services/pgp.service';
import { StorageService } from '../services/storage.service';

export function useMessages(roomId, identity) {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (!roomId) return undefined;

    // Load local messages first
    async function loadLocal() {
      const stored = await StorageService.getMessages(roomId);
      setMessages(stored);
    }
    loadLocal();

    // Listen for new messages
    const unsubscribe = P2PService.listenMessages(roomId, async (msg) => {
      // Check if message already exists
      setMessages(prev => {
        if (prev.find(m => m.id === msg.id)) return prev;
        
        const newMsgs = [...prev, msg].sort((a, b) => a.timestamp - b.timestamp);
        // Persist new message locally
        StorageService.saveMessage(roomId, msg);
        return newMsgs;
      });
    });

    return () => {
      unsubscribe?.();
    };
  }, [roomId]);

  const sendMessage = async (content, media = null) => {
    if (!identity) return;

    // Sign the content
    const signed = await PGPService.signMessage(
      JSON.stringify({ content, media, timestamp: Date.now() }),
      identity.privateKey
    );

    const messageObj = {
      sender: identity.username,
      signedContent: signed,
      timestamp: Date.now(),
      type: media ? 'media' : 'text'
    };

    await P2PService.sendMessage(roomId, messageObj);
  };

  return { messages, sendMessage };
}
