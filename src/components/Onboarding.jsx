import React, { useState } from 'react';
import { Mail, User, Shield, ChevronRight } from 'lucide-react';
import { StorageService } from '../services/storage.service';

function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step === 1) {
      setStep(2);
    } else {
      setIsGenerating(true);

      try {
        await onComplete(username.trim(), email.trim());
      } finally {
        setIsGenerating(false);
      }
    }
  };

  return (
    <div className="onboarding-ctrl" style={{ padding: '40px 20px', maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
      <header style={{ marginBottom: '60px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', marginBottom: '10px' }}>NullComms</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Secure, Serverless, Sovereign.</p>
      </header>

      <form onSubmit={handleSubmit} className="ios-card" style={{ padding: '30px' }}>
        {step === 1 ? (
          <div className="step-1">
            <h2 style={{ marginBottom: '20px', fontSize: '20px' }}>Your Email</h2>
            <div style={{ position: 'relative', marginBottom: '30px' }}>
              <Mail size={20} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
              <input 
                type="email" 
                placeholder="email@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
            <button type="submit" className="ios-btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              Next <ChevronRight size={18} />
            </button>
          </div>
        ) : (
          <div className="step-2">
            <h2 style={{ marginBottom: '20px', fontSize: '20px' }}>Choose Username</h2>
            <div style={{ position: 'relative', marginBottom: '30px' }}>
              <User size={20} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--system-gray)' }} />
              <input 
                type="text" 
                placeholder="unique_handle"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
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
            {isGenerating ? (
              <div style={{ textAlign: 'center' }}>
                <div className="spinner" style={{ marginBottom: '15px', color: 'var(--system-blue)' }}>Generating PGP Keys...</div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>This may take a moment. Securely crafting your digital identity.</p>
              </div>
            ) : (
              <button type="submit" className="ios-btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                Create Account <Shield size={18} />
              </button>
            )}
          </div>
        )}
      </form>
      
      <footer style={{ marginTop: 'auto', padding: '40px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
        <p style={{ marginBottom: '10px' }}>Zero servers. Zero cloud. Just you and your peers.</p>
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
