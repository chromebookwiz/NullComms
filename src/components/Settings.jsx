import React, { useState } from 'react';
import { ChevronLeft, Trash2, Moon, Sun, Palette, Copy, Check } from 'lucide-react';
import { StorageService } from '../services/storage.service';

function Settings({ identity, onBack, onLogout }) {
  const [copied, setCopied] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'system');

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteAccount = async () => {
    await StorageService.clearAll();
    onLogout();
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
              <span style={{ color: 'var(--text-secondary)' }}>Email</span>
              <span style={{ fontWeight: '600' }}>{identity.email || 'Not shared'}</span>
            </div>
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
                  Delete Everything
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
