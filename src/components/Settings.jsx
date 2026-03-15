import React, { useState } from 'react';
import { ChevronLeft, Trash2, Moon, Sun, Palette, Copy, Check, Mail, KeyRound, Shield } from 'lucide-react';

function Settings({ identity, onBack, onLogout, onReserve, onDeleteAccount }) {
  const [copied, setCopied] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'system');
  const [reserveEmail, setReserveEmail] = useState('');
  const [reservePassword, setReservePassword] = useState('');
  const [reserveConfirmPassword, setReserveConfirmPassword] = useState('');
  const [reserveError, setReserveError] = useState('');
  const [reserveSuccess, setReserveSuccess] = useState('');
  const [isReserving, setIsReserving] = useState(false);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteAccount = async () => {
    await onDeleteAccount();
  };

  const handleReserveIdentity = async (e) => {
    e.preventDefault();
    setReserveError('');
    setReserveSuccess('');

    if (!reserveEmail.trim()) {
      setReserveError('Email is required to reserve an identity.');
      return;
    }

    if (reservePassword.length < 8) {
      setReserveError('Use at least 8 characters for the reservation password.');
      return;
    }

    if (reservePassword !== reserveConfirmPassword) {
      setReserveError('Passwords do not match.');
      return;
    }

    setIsReserving(true);

    try {
      await onReserve(reserveEmail.trim(), reservePassword);
      setReserveSuccess('Identity reserved. You can now restore it on another device with this email and password.');
      setReserveEmail('');
      setReservePassword('');
      setReserveConfirmPassword('');
    } catch (error) {
      setReserveError(error.message || 'Failed to reserve identity.');
    } finally {
      setIsReserving(false);
    }
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    // In a real app, this would trigger a theme update in the root or via context
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  return (
    <div className="settings-ctrl" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header className="ios-glass" style={{ padding: '40px 20px 10px', display: 'flex', alignItems: 'center', gap: '15px', zIndex: 10 }}>
        <button onClick={onBack} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
          <ChevronLeft size={28} color="var(--system-blue)" />
        </button>
        <h2 style={{ fontSize: '17px', fontWeight: '700' }}>Settings</h2>
      </header>

      <main style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '25px' }}>
        
        <section>
          <h3 style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '10px', marginLeft: '10px' }}>Account Info</h3>
          <div className="ios-card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Username</span>
              <span style={{ fontWeight: '600' }}>{identity.username}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Persistence</span>
              <span style={{ fontWeight: '600' }}>{identity.isReserved ? 'Reserved' : 'Local only'}</span>
            </div>
          </div>
        </section>

        <section>
          <h3 style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '10px', marginLeft: '10px' }}>Identity Backup</h3>
          <div className="ios-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {identity.isReserved ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--system-green)' }}>
                  <Shield size={18} />
                  <span style={{ fontWeight: '600' }}>This identity is reserved</span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Restore it on any device with {identity.reservedEmail || 'your reservation email'} and your password. Only the encrypted identity bundle is stored permanently.
                </p>
              </>
            ) : (
              <form onSubmit={handleReserveIdentity} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Reserve @{identity.username} if you want to keep it across devices. Messages and presence stay temporary.
                </p>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
                  <input
                    type="email"
                    value={reserveEmail}
                    onChange={(e) => setReserveEmail(e.target.value)}
                    placeholder="email@example.com"
                    autoComplete="email"
                    style={{ width: '100%', padding: '12px 12px 12px 38px', borderRadius: '10px', border: '1px solid var(--system-gray)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div style={{ position: 'relative' }}>
                  <KeyRound size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
                  <input
                    type="password"
                    value={reservePassword}
                    onChange={(e) => setReservePassword(e.target.value)}
                    placeholder="password"
                    autoComplete="new-password"
                    style={{ width: '100%', padding: '12px 12px 12px 38px', borderRadius: '10px', border: '1px solid var(--system-gray)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div style={{ position: 'relative' }}>
                  <KeyRound size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
                  <input
                    type="password"
                    value={reserveConfirmPassword}
                    onChange={(e) => setReserveConfirmPassword(e.target.value)}
                    placeholder="confirm password"
                    autoComplete="new-password"
                    style={{ width: '100%', padding: '12px 12px 12px 38px', borderRadius: '10px', border: '1px solid var(--system-gray)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </div>
                {reserveError ? <p style={{ fontSize: '12px', color: 'var(--system-red)' }}>{reserveError}</p> : null}
                {reserveSuccess ? <p style={{ fontSize: '12px', color: 'var(--system-green)' }}>{reserveSuccess}</p> : null}
                <button type="submit" className="ios-btn-primary" disabled={isReserving} style={{ width: '100%' }}>
                  {isReserving ? 'Reserving...' : 'Reserve Identity'}
                </button>
              </form>
            )}
          </div>
        </section>

        <section>
          <h3 style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '10px', marginLeft: '10px' }}>PGP Security</h3>
          <div className="ios-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Public Key</span>
              <button 
                onClick={() => copyToClipboard(identity.publicKey)}
                style={{ border: 'none', background: 'transparent', color: 'var(--system-blue)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px' }}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre style={{ 
              fontSize: '10px', 
              background: 'var(--bg-primary)', 
              padding: '10px', 
              borderRadius: '8px', 
              overflowX: 'auto',
              maxHeight: '100px',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-secondary)'
            }}>
              {identity.publicKey}
            </pre>
          </div>
        </section>

        <section>
          <h3 style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '10px', marginLeft: '10px' }}>Appearance</h3>
          <div className="ios-card" style={{ display: 'flex', justifyContent: 'space-around', padding: '15px' }}>
            <button 
              onClick={() => handleThemeChange('light')}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', border: 'none', background: 'transparent', opacity: theme === 'light' ? 1 : 0.5 }}
            >
              <Sun size={24} color={theme === 'light' ? 'var(--system-blue)' : 'var(--system-gray)'} />
              <span style={{ fontSize: '12px' }}>Light</span>
            </button>
            <button 
              onClick={() => handleThemeChange('dark')}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', border: 'none', background: 'transparent', opacity: theme === 'dark' ? 1 : 0.5 }}
            >
              <Moon size={24} color={theme === 'dark' ? 'var(--system-blue)' : 'var(--system-gray)'} />
              <span style={{ fontSize: '12px' }}>Dark</span>
            </button>
            <button 
              onClick={() => handleThemeChange('system')}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', border: 'none', background: 'transparent', opacity: theme === 'system' ? 1 : 0.5 }}
            >
              <Palette size={24} color={theme === 'system' ? 'var(--system-blue)' : 'var(--system-gray)'} />
              <span style={{ fontSize: '12px' }}>System</span>
            </button>
          </div>
        </section>

        <section style={{ marginTop: 'auto' }}>
          {!showConfirmDelete ? (
            <button 
              onClick={() => setShowConfirmDelete(true)}
              style={{ 
                width: '100%', 
                padding: '15px', 
                borderRadius: '12px', 
                background: 'rgba(255, 59, 48, 0.1)', 
                color: 'var(--system-red)',
                border: 'none',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Trash2 size={20} /> Delete Account & Data
            </button>
          ) : (
            <div className="ios-card" style={{ border: '1px solid var(--system-red)' }}>
              <p style={{ textAlign: 'center', marginBottom: '15px', fontWeight: '600' }}>Are you absolutely sure?</p>
              <p style={{ textAlign: 'center', marginBottom: '15px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                This deletes the identity, clears every local key/message/draft, and removes any reserved identity record from the server.
              </p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => setShowConfirmDelete(false)}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid var(--system-gray)', background: 'transparent' }}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDeleteAccount}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', background: 'var(--system-red)', color: 'white', border: 'none' }}
                >
                  Delete Account
                </button>
              </div>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}

export default Settings;
