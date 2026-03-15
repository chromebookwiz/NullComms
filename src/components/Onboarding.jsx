import React, { useState } from 'react';
import { KeyRound, Mail, Shield, User } from 'lucide-react';
import { StorageService } from '../services/storage.service';
import { IdentityService } from '../services/identity.service';

function Onboarding({ onComplete, onRestore }) {
  const [mode, setMode] = useState('create');
  const [username, setUsername] = useState('');
  const [restoreEmail, setRestoreEmail] = useState('');
  const [restorePassword, setRestorePassword] = useState('');
  const [availability, setAvailability] = useState(null);
  const [formError, setFormError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const normalizedUsername = IdentityService.normalizeUsername(username);

  const handleUsernameChange = async (nextValue) => {
    setUsername(nextValue);
    setFormError('');

    const nextUsername = IdentityService.normalizeUsername(nextValue);

    if (nextUsername.length < 3) {
      setAvailability(null);
      return;
    }

    try {
      const nextAvailability = await IdentityService.checkUsername(nextUsername);
      setAvailability(nextAvailability);
    } catch {
      setAvailability(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    setFormError('');

    try {
      if (mode === 'create') {
        if (!normalizedUsername) {
          throw new Error('Choose a username first.');
        }

        await onComplete(normalizedUsername);
      } else {
        if (!restoreEmail.trim() || !restorePassword) {
          throw new Error('Email and password are required to restore a reserved identity.');
        }

        await onRestore(restoreEmail.trim(), restorePassword);
      }
    } catch (error) {
      setFormError(error.message || 'Unable to continue.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="onboarding-ctrl" style={{ padding: '40px 20px', maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
      <header style={{ marginBottom: '60px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', marginBottom: '10px' }}>NullComms</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Identity-first private messaging on Vercel.</p>
      </header>

      <form onSubmit={handleSubmit} className="ios-card" style={{ padding: '30px' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
          <button
            type="button"
            onClick={() => { setMode('create'); setFormError(''); }}
            className="ios-btn-primary"
            style={{ flex: 1, opacity: mode === 'create' ? 1 : 0.55 }}
          >
            New Identity
          </button>
          <button
            type="button"
            onClick={() => { setMode('restore'); setFormError(''); }}
            className="ios-btn-primary"
            style={{ flex: 1, opacity: mode === 'restore' ? 1 : 0.55 }}
          >
            Restore
          </button>
        </div>
        <div>
          <h2 style={{ marginBottom: '20px', fontSize: '20px' }}>
            {mode === 'create' ? 'Create a Local Identity' : 'Restore a Reserved Identity'}
          </h2>
          {mode === 'create' ? (
            <>
              <div style={{ position: 'relative', marginBottom: '16px' }}>
                <User size={20} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
                <input 
                  type="text" 
                  placeholder="choose-a-username"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => { void handleUsernameChange(e.target.value); }}
                  style={{
                    width: '100%',
                    padding: '12px 12px 12px 40px',
                    borderRadius: '10px',
                    border: '1px solid var(--system-gray)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '16px'
                  }}
                />
              </div>
              <p style={{ marginBottom: '12px', fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'left' }}>
                Lowercase letters, numbers, underscores, and dashes only.
              </p>
              {normalizedUsername && normalizedUsername !== username.trim() ? (
                <p style={{ marginBottom: '10px', fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'left' }}>
                  Your public identity will be {normalizedUsername}
                </p>
              ) : null}
              {availability?.username === normalizedUsername ? (
                <p style={{
                  marginBottom: '24px',
                  fontSize: '12px',
                  color: availability.available ? 'var(--system-green)' : 'var(--system-red)',
                  textAlign: 'left'
                }}>
                  {availability.available
                    ? 'This identity is available now.'
                    : availability.reserved
                      ? 'This identity is reserved. Restore it instead.'
                      : 'This identity is already active online.'}
                </p>
              ) : (
                <div style={{ marginBottom: '24px' }} />
              )}
            </>
          ) : (
            <>
              <div style={{ position: 'relative', marginBottom: '16px' }}>
                <Mail size={20} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
                <input 
                  type="email" 
                  placeholder="reserved@email.com"
                  autoComplete="email"
                  value={restoreEmail}
                  onChange={(e) => setRestoreEmail(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 12px 12px 40px',
                    borderRadius: '10px',
                    border: '1px solid var(--system-gray)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '16px'
                  }}
                />
              </div>
              <div style={{ position: 'relative', marginBottom: '24px' }}>
                <KeyRound size={20} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
                <input 
                  type="password" 
                  placeholder="password"
                  autoComplete="current-password"
                  value={restorePassword}
                  onChange={(e) => setRestorePassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 12px 12px 40px',
                    borderRadius: '10px',
                    border: '1px solid var(--system-gray)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '16px'
                  }}
                />
              </div>
            </>
          )}
          {formError ? (
            <p style={{ marginBottom: '20px', fontSize: '12px', color: 'var(--system-red)', textAlign: 'left' }}>
              {formError}
            </p>
          ) : null}
          {isGenerating ? (
            <div style={{ textAlign: 'center' }}>
              <div className="spinner" style={{ marginBottom: '15px', color: 'var(--system-blue)' }}>
                {mode === 'create' ? 'Generating PGP Keys...' : 'Restoring Identity...'}
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {mode === 'create'
                  ? 'Your keys stay local unless you later choose to reserve this identity.'
                  : 'Decrypting your reserved identity bundle for this device.'}
              </p>
            </div>
          ) : (
            <button type="submit" className="ios-btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              {mode === 'create' ? 'Create Identity' : 'Restore Identity'} <Shield size={18} />
            </button>
          )}
        </div>
      </form>
      
      <footer style={{ marginTop: 'auto', padding: '40px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
        <p style={{ marginBottom: '10px' }}>Messages, typing, and call signaling stay temporary. Only reserved identities persist.</p>
        <button 
          onClick={async () => { if(confirm("Clear all identity and message data?")) { await StorageService.clearAll(); window.location.reload(); } }}
          style={{ border: 'none', background: 'transparent', color: 'var(--system-gray)', textDecoration: 'underline', cursor: 'pointer' }}
        >
          Reset Local Data
        </button>
      </footer>
    </div>
  );
}

export default Onboarding;
