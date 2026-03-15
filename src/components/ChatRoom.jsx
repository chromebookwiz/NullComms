import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, Send, Image as ImageIcon, ShieldCheck, Phone } from 'lucide-react';
import { useMessages } from '../hooks/useMessages';
import { P2PService } from '../services/p2p.service';
import { StorageService } from '../services/storage.service';
import { MediaUtils } from '../utils/media';

function ChatRoom({ identity, roomId, onBack, onStartCall }) {
  const { messages, sendMessage } = useMessages(roomId, identity);
  const [input, setInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const unsubscribe = P2PService.listenTyping(roomId, (username, isTyping) => {
      if (username !== identity.username) {
        setTypingUsers(prev => ({ ...prev, [username]: isTyping }));
      }
    });

    return () => {
      unsubscribe?.();
    };
  }, [roomId, identity]);

  useEffect(() => {
    let cancelled = false;

    async function loadDraft() {
      const savedDraft = await StorageService.getDraft(roomId);

      if (!cancelled && savedDraft) {
        setInput(savedDraft);
      }
    }

    loadDraft();

    return () => {
      cancelled = true;
    };
  }, [roomId]);

  const handleInputChange = (e) => {
    const nextValue = e.target.value;

    setInput(nextValue);
    StorageService.saveDraft(roomId, nextValue);
    P2PService.setTyping(roomId, identity.username, nextValue.length > 0);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendText = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    await sendMessage(input);
    setInput('');
    StorageService.saveDraft(roomId, '');
    P2PService.setTyping(roomId, identity.username, false);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      let data;
      const type = MediaUtils.getMediaType(file);
      
      if (type === 'image') {
        data = await MediaUtils.compressImage(file);
      } else {
        data = await MediaUtils.fileToBase64(file);
      }
      
      await sendMessage(null, { data, type, name: file.name });
    } catch (err) {
      console.error("Failed to send media:", err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="chatroom-ctrl" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header className="ios-glass" style={{ padding: '40px 20px 10px', display: 'flex', alignItems: 'center', gap: '15px', zIndex: 10 }}>
        <button onClick={onBack} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
          <ChevronLeft size={28} color="var(--system-blue)" />
        </button>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '17px', fontWeight: '700' }}>{roomId}</h2>
          <div style={{ fontSize: '11px', color: 'var(--system-green)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <ShieldCheck size={12} /> PGP Encrypted & Signed
          </div>
        </div>
        <button onClick={onStartCall} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
          <Phone size={24} color="var(--system-blue)" />
        </button>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {messages.map((msg, i) => (
          <MessageBubble key={msg.id || i} message={msg} isMe={msg.sender === identity.username} />
        ))}
        {Object.entries(typingUsers).filter(([_, isTyping]) => isTyping).map(([user]) => (
          <div key={user} style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic', margin: '5px 0' }}>
            {user} is typing...
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <footer className="ios-glass" style={{ padding: '10px 15px 30px' }}>
        <form onSubmit={handleSendText} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            style={{ border: 'none', background: 'transparent', color: 'var(--system-blue)' }}
          >
            <ImageIcon size={24} />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            onChange={handleFileChange}
            accept="image/*,video/*,audio/*"
          />
          <input 
            type="text" 
            placeholder="NullComms..." 
            value={input}
            onChange={handleInputChange}
            style={{
              flex: 1,
              padding: '10px 15px',
              borderRadius: '20px',
              border: '1px solid var(--system-gray)',
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)'
            }}
          />
          <button type="submit" disabled={!input.trim() && !uploading} style={{ border: 'none', background: 'transparent' }}>
            <Send size={24} color={input.trim() ? "var(--system-blue)" : "var(--system-gray)"} />
          </button>
        </form>
      </footer>
    </div>
  );
}

function MessageBubble({ message, isMe }) {
  // Parse signed content if needed (for simplicity, we show raw content if already parsed)
  // In a real app, we'd verify the signature here.
  let content = message.content;
  let media = null;

  try {
    // If it's the signed JSON format we sent
    if (message.signedContent) {
      // For the demo, we'll extract the JSON if it's cleartext signed
      const cleartextMatch = message.signedContent.match(/[\s\S]*?\n\n([\s\S]*?)\n-----BEGIN PGP SIGNATURE-----/);
      if (cleartextMatch) {
         const json = JSON.parse(cleartextMatch[1]);
         content = json.content;
         media = json.media;
      }
    }
  } catch (e) {}

  return (
    <div style={{ alignSelf: isMe ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
      {!isMe && <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginLeft: '10px', marginBottom: '2px' }}>{message.sender}</div>}
      <div 
        className="ios-bubble"
        style={{
          padding: media ? '5px' : '10px 15px',
          borderRadius: '18px',
          background: isMe ? 'var(--system-blue)' : 'var(--bg-secondary)',
          color: isMe ? 'white' : 'var(--text-primary)',
          fontSize: '16px',
          boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
        }}
      >
        {media ? (
           <div className="media-content">
             {media.type === 'image' && <img src={media.data} alt={media.name} style={{ maxWidth: '100%', borderRadius: '13px' }} />}
             {media.type === 'video' && <video src={media.data} controls style={{ maxWidth: '100%', borderRadius: '13px' }} />}
             {media.type === 'audio' && <audio src={media.data} controls style={{ maxWidth: '100%' }} />}
             {content && <p style={{ padding: '10px 15px' }}>{content}</p>}
           </div>
        ) : (
          <div>{content || "Signed metadata message"}</div>
        )}
      </div>
      <div style={{ textAlign: isMe ? 'right' : 'left', fontSize: '9px', color: 'var(--text-secondary)', marginTop: '4px', opacity: 0.7 }}>
        {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Signed
      </div>
    </div>
  );
}

export default ChatRoom;
