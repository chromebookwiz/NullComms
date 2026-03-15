import { useState, useEffect } from 'react';
import { StorageService } from '../services/storage.service';
import { PGPService } from '../services/pgp.service';
import { P2PService } from '../services/p2p.service';
import { IdentityService } from '../services/identity.service';

const SESSION_ID_KEY = 'nullcomms:session:active_session_id';

function getOrCreateSessionId() {
  const existingSessionId = window.sessionStorage.getItem(SESSION_ID_KEY);

  if (existingSessionId) {
    return existingSessionId;
  }

  const sessionId = window.crypto.randomUUID();
  window.sessionStorage.setItem(SESSION_ID_KEY, sessionId);
  return sessionId;
}

function hydrateIdentity(identity) {
  if (!identity) {
    return null;
  }

  return {
    ...identity,
    sessionId: getOrCreateSessionId(),
    isReserved: Boolean(identity.isReserved),
    reservedEmail: identity.reservedEmail || '',
    reservationToken: identity.reservationToken || '',
  };
}

export function useIdentity() {
  const [identity, setIdentity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadIdentity() {
      try {
        const stored = await StorageService.getIdentity();
        if (stored) {
          const hydratedIdentity = hydrateIdentity(stored);
          setIdentity(hydratedIdentity);
          await StorageService.saveIdentity(hydratedIdentity);
          await P2PService.registerUser(hydratedIdentity.username, hydratedIdentity.publicKey, hydratedIdentity);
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

    P2PService.registerUser(identity.username, identity.publicKey, identity).catch((registrationError) => {
      console.error('Failed to refresh presence:', registrationError);
    });

    const heartbeat = window.setInterval(() => {
      P2PService.registerUser(identity.username, identity.publicKey, identity).catch((registrationError) => {
        console.error('Failed to refresh presence:', registrationError);
      });
    }, 30000);

    return () => {
      window.clearInterval(heartbeat);
    };
  }, [identity]);

  useEffect(() => {
    if (!identity) {
      return undefined;
    }

    const handlePageHide = () => {
      const sent = IdentityService.releaseIdentitySessionOnUnload(identity);

      if (!sent) {
        void P2PService.releaseUser(identity, { keepalive: true });
      }
    };

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [identity]);

  const createIdentity = async (username) => {
    setLoading(true);
    setError(null);

    try {
      const availability = await IdentityService.checkUsername(username);

      if (!availability.available) {
        throw new Error(
          availability.reserved
            ? 'That identity is reserved. Restore it with email and password.'
            : 'That identity is already active online. Pick a different one.'
        );
      }

      const keys = await PGPService.generateKeyPair(username);
      const newIdentity = {
        username,
        publicKey: keys.publicKey,
        privateKey: keys.privateKey,
        revocationCertificate: keys.revocationCertificate,
        createdAt: Date.now(),
        sessionId: getOrCreateSessionId(),
        isReserved: false,
        reservedEmail: '',
        reservationToken: '',
      };

      await StorageService.saveIdentity(newIdentity);
      setIdentity(newIdentity);
      await P2PService.registerUser(username, keys.publicKey, newIdentity);
      setLoading(false);
      return newIdentity;
    } catch (err) {
      console.error("Failed to create identity:", err);
      setError("Crypto Error: " + err.message);
      setLoading(false);
      throw err;
    }
  };

  const restoreIdentity = async (email, password) => {
    setLoading(true);
    setError(null);

    try {
      const restoredIdentity = await IdentityService.restoreIdentity(email, password);
      const hydratedIdentity = {
        ...restoredIdentity,
        sessionId: getOrCreateSessionId(),
      };

      await StorageService.saveIdentity(hydratedIdentity);
      setIdentity(hydratedIdentity);
      await P2PService.registerUser(hydratedIdentity.username, hydratedIdentity.publicKey, hydratedIdentity);
      setLoading(false);
      return hydratedIdentity;
    } catch (err) {
      console.error('Failed to restore identity:', err);
      setError(`Restore Error: ${err.message}`);
      setLoading(false);
      throw err;
    }
  };

  const reserveIdentity = async (email, password) => {
    if (!identity) {
      throw new Error('Create or restore an identity before reserving it.');
    }

    setLoading(true);
    setError(null);

    try {
      const reservation = await IdentityService.reserveIdentity(identity, email, password);
      const nextIdentity = {
        ...identity,
        isReserved: true,
        reservedEmail: reservation.reservedEmail,
        reservationToken: reservation.reservationToken,
      };

      await StorageService.saveIdentity(nextIdentity);
      setIdentity(nextIdentity);
      await P2PService.registerUser(nextIdentity.username, nextIdentity.publicKey, nextIdentity);
      setLoading(false);
      return nextIdentity;
    } catch (err) {
      console.error('Failed to reserve identity:', err);
      setError(`Reservation Error: ${err.message}`);
      setLoading(false);
      throw err;
    }
  };

  const clearIdentity = async () => {
    if (identity) {
      await IdentityService.releaseIdentitySession(identity).catch((releaseError) => {
        console.error('Failed to release identity session:', releaseError);
      });
    }

    await StorageService.clearAll();
    window.sessionStorage.removeItem(SESSION_ID_KEY);
    setIdentity(null);
  };

  const deleteIdentity = async () => {
    if (identity) {
      await IdentityService.deleteIdentity(identity).catch((deleteError) => {
        console.error('Failed to delete identity:', deleteError);
        throw deleteError;
      });
    }

    await StorageService.clearAll();
    window.sessionStorage.removeItem(SESSION_ID_KEY);
    setIdentity(null);
  };

  return { identity, loading, error, createIdentity, restoreIdentity, reserveIdentity, clearIdentity, deleteIdentity };
}
