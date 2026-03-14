import { useState, useEffect } from 'react';
import { StorageService } from '../services/storage.service';
import { PGPService } from '../services/pgp.service';
import { P2PService } from '../services/p2p.service';

export function useIdentity() {
  const [identity, setIdentity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadIdentity() {
      try {
        const stored = await StorageService.getIdentity();
        if (stored) {
          setIdentity(stored);
          P2PService.registerUser(stored.username, stored.publicKey, stored);
        }
      } catch (err) {
        console.error("Failed to load identity:", err);
        setError("Storage Error: " + err.message);
      } finally {
        setLoading(false);
      }
    }
    loadIdentity();
  }, []);

  useEffect(() => {
    if (!identity) {
      return undefined;
    }

    P2PService.registerUser(identity.username, identity.publicKey, identity);

    const heartbeat = window.setInterval(() => {
      P2PService.registerUser(identity.username, identity.publicKey, identity);
    }, 30000);

    return () => {
      window.clearInterval(heartbeat);
    };
  }, [identity]);

  const createIdentity = async (username, email) => {
    setLoading(true);
    setError(null);
    try {
      const keys = await PGPService.generateKeyPair(username, email);
      const normalizedEmail = email || '';
      const newIdentity = {
        username,
        email: normalizedEmail,
        publicKey: keys.publicKey,
        privateKey: keys.privateKey,
        revokationCertificate: keys.revokationCertificate,
        createdAt: Date.now()
      };
      await StorageService.saveIdentity(newIdentity);
      setIdentity(newIdentity);
      P2PService.registerUser(username, keys.publicKey, newIdentity);
      setLoading(false);
      return newIdentity;
    } catch (err) {
      console.error("Failed to create identity:", err);
      setError("Crypto Error: " + err.message);
      setLoading(false);
      throw err;
    }
  };

  return { identity, loading, error, createIdentity };
}
