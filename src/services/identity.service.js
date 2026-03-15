import { IdentityCryptoService } from './identity-crypto.service';

function normalizeUsername(username) {
  return String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
}

async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    keepalive: options.keepalive ?? false,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || 'Request failed.');
  }

  return payload;
}

export const IdentityService = {
  normalizeUsername,

  async checkUsername(username) {
    const normalized = normalizeUsername(username);

    if (!normalized) {
      return { username: '', available: false, reserved: false, online: false };
    }

    return requestJson(`/api/identity/check?username=${encodeURIComponent(normalized)}`);
  },

  async reserveIdentity(identity, email, password) {
    const bundle = await IdentityCryptoService.encryptIdentity(
      {
        username: identity.username,
        publicKey: identity.publicKey,
        privateKey: identity.privateKey,
        revocationCertificate: identity.revocationCertificate || '',
        createdAt: identity.createdAt,
      },
      password,
    );

    return requestJson('/api/identity/reserve', {
      method: 'POST',
      body: JSON.stringify({
        username: identity.username,
        email,
        password,
        bundle,
        publicKey: identity.publicKey,
        createdAt: identity.createdAt,
      }),
    });
  },

  async restoreIdentity(email, password) {
    const payload = await requestJson('/api/identity/restore', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const identity = await IdentityCryptoService.decryptIdentity(payload.bundle, password);

    return {
      ...identity,
      isReserved: true,
      reservationToken: payload.reservationToken,
      reservedEmail: payload.reservedEmail,
    };
  },

  async releaseIdentitySession(identity, options = {}) {
    if (!identity?.username || !identity?.sessionId) {
      return;
    }

    await requestJson('/api/identity/logout', {
      method: 'POST',
      keepalive: Boolean(options.keepalive),
      body: JSON.stringify({
        username: identity.username,
        sessionId: identity.sessionId,
      }),
    });
  },

  releaseIdentitySessionOnUnload(identity) {
    if (!identity?.username || !identity?.sessionId || !navigator.sendBeacon) {
      return false;
    }

    const payload = new Blob([
      JSON.stringify({
        username: identity.username,
        sessionId: identity.sessionId,
      }),
    ], { type: 'application/json' });

    return navigator.sendBeacon('/api/identity/logout', payload);
  },

  async deleteIdentity(identity) {
    if (!identity?.username || !identity?.sessionId) {
      return { ok: true, deletedReservation: false };
    }

    return requestJson('/api/identity/delete', {
      method: 'POST',
      body: JSON.stringify({
        username: identity.username,
        sessionId: identity.sessionId,
        reservationToken: identity.reservationToken || '',
      }),
    });
  },
};
