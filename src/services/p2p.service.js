const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...JSON_HEADERS,
      ...(options.headers || {}),
    },
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || 'Network request failed.');
  }

  return payload;
}

function startPolling(task, intervalMs) {
  let cancelled = false;
  let timeoutId = null;

  async function poll() {
    if (cancelled) {
      return;
    }

    try {
      await task();
    } catch (error) {
      console.error('Polling error:', error);
    } finally {
      if (!cancelled) {
        timeoutId = window.setTimeout(poll, intervalMs);
      }
    }
  }

  void poll();

  return () => {
    cancelled = true;

    if (timeoutId) {
      window.clearTimeout(timeoutId);
    }
  };
}

export const P2PService = {
  hasConfiguredPeers() {
    return true;
  },

  getDirectRoomId(userA, userB) {
    const peers = [userA, userB]
      .filter(Boolean)
      .map((value) => value.trim().toLowerCase())
      .sort();

    return `dm__${peers.join('__')}`;
  },

  joinRoom(roomId) {
    return roomId;
  },

  async sendMessage(roomId, message) {
    const payload = await requestJson(`/api/rooms/${encodeURIComponent(roomId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });

    return payload.id;
  },

  listenMessages(roomId, callback) {
    const seenMessageIds = new Set();

    return startPolling(async () => {
      const payload = await requestJson(`/api/rooms/${encodeURIComponent(roomId)}/messages`);

      (payload.messages || []).forEach((message) => {
        if (!message?.id || seenMessageIds.has(message.id)) {
          return;
        }

        seenMessageIds.add(message.id);
        callback(message);
      });
    }, 2500);
  },

  async registerUser(username, publicKey, profile = {}) {
    const payload = await requestJson('/api/identity/presence', {
      method: 'POST',
      body: JSON.stringify({
        username,
        publicKey,
        createdAt: profile.createdAt || Date.now(),
        sessionId: profile.sessionId,
        reservationToken: profile.reservationToken || '',
      }),
    });

    return payload.presence;
  },

  async releaseUser(profile = {}, options = {}) {
    if (!profile.username || !profile.sessionId) {
      return;
    }

    await requestJson('/api/identity/logout', {
      method: 'POST',
      keepalive: Boolean(options.keepalive),
      body: JSON.stringify({
        username: profile.username,
        sessionId: profile.sessionId,
      }),
    });
  },

  watchUsers(callback) {
    const previousSnapshot = new Map();

    return startPolling(async () => {
      const payload = await requestJson('/api/directory');

      (payload.users || []).forEach((user) => {
        const nextSignature = `${user.publicKey}:${user.lastSeen}`;

        if (previousSnapshot.get(user.username) === nextSignature) {
          return;
        }

        previousSnapshot.set(user.username, nextSignature);
        callback(user);
      });
    }, 5000);
  },

  async findUser(username) {
    return requestJson(`/api/identity/check?username=${encodeURIComponent(username)}`);
  },

  async sendSignal(roomId, data) {
    const payload = await requestJson(`/api/rooms/${encodeURIComponent(roomId)}/signals`, {
      method: 'POST',
      body: JSON.stringify({ signal: data }),
    });

    return payload.id;
  },

  listenSignals(roomId, callback) {
    const seenSignalIds = new Set();

    return startPolling(async () => {
      const payload = await requestJson(`/api/rooms/${encodeURIComponent(roomId)}/signals`);

      (payload.signals || []).forEach((signal) => {
        if (!signal?.id || seenSignalIds.has(signal.id)) {
          return;
        }

        seenSignalIds.add(signal.id);
        callback(signal);
      });
    }, 1500);
  },

  async setTyping(roomId, username, isTyping) {
    await requestJson(`/api/rooms/${encodeURIComponent(roomId)}/typing`, {
      method: 'POST',
      body: JSON.stringify({ username, isTyping }),
    });
  },

  listenTyping(roomId, callback) {
    let activeUsers = new Set();

    return startPolling(async () => {
      const payload = await requestJson(`/api/rooms/${encodeURIComponent(roomId)}/typing`);
      const nextUsers = new Set(payload.usernames || []);
      const changedUsers = new Set([...activeUsers, ...nextUsers]);

      changedUsers.forEach((username) => {
        callback(username, nextUsers.has(username));
      });

      activeUsers = nextUsers;
    }, 1200);
  },
};

