import { get, set, del, keys } from 'idb-keyval';

const IDENTITY_KEY = 'identity';
const SESSION_PREFIX = 'nullcomms:session:';
const SESSION_IDENTITY_KEY = `${SESSION_PREFIX}identity`;
const SESSION_MESSAGE_KEY = (chatId) => `${SESSION_PREFIX}messages:${chatId}`;
const SESSION_DRAFT_KEY = (chatId) => `${SESSION_PREFIX}draft:${chatId}`;
const SESSION_RECENT_ROOMS_KEY = `${SESSION_PREFIX}recent_rooms`;

function readSessionJson(key, fallbackValue) {
  const rawValue = window.sessionStorage.getItem(key);

  if (!rawValue) {
    return fallbackValue;
  }

  try {
    return JSON.parse(rawValue);
  } catch {
    return fallbackValue;
  }
}

function writeSessionJson(key, value) {
  window.sessionStorage.setItem(key, JSON.stringify(value));
}

function clearSessionNamespace() {
  const sessionKeys = [];

  for (let index = 0; index < window.sessionStorage.length; index += 1) {
    const key = window.sessionStorage.key(index);

    if (key?.startsWith(SESSION_PREFIX)) {
      sessionKeys.push(key);
    }
  }

  sessionKeys.forEach((key) => {
    window.sessionStorage.removeItem(key);
  });
}

export const StorageService = {
  /**
   * Save user identity (PGP keys, username, and optional reservation metadata)
   */
  async saveIdentity(identity) {
    if (identity?.isReserved) {
      const persistentIdentity = { ...identity };
      delete persistentIdentity.sessionId;
      await set(IDENTITY_KEY, persistentIdentity);
      window.sessionStorage.removeItem(SESSION_IDENTITY_KEY);
      return;
    }

    await del(IDENTITY_KEY);
    writeSessionJson(SESSION_IDENTITY_KEY, identity);
  },

  /**
   * Get user identity
   */
  async getIdentity() {
    const sessionIdentity = readSessionJson(SESSION_IDENTITY_KEY, null);

    if (sessionIdentity) {
      return sessionIdentity;
    }

    return await get(IDENTITY_KEY);
  },

  /**
   * Remove the local identity only.
   */
  async clearIdentity() {
    window.sessionStorage.removeItem(SESSION_IDENTITY_KEY);
    await del(IDENTITY_KEY);
  },

  /**
   * Save a message locally
   */
  async saveMessage(chatId, message) {
    const existingMessages = readSessionJson(SESSION_MESSAGE_KEY(chatId), []);
    existingMessages.push(message);
    writeSessionJson(SESSION_MESSAGE_KEY(chatId), existingMessages);
  },

  /**
   * Get messages for a specific chat
   */
  async getMessages(chatId) {
    return readSessionJson(SESSION_MESSAGE_KEY(chatId), []);
  },

  /**
   * Save a draft
   */
  async saveDraft(chatId, draft) {
    window.sessionStorage.setItem(SESSION_DRAFT_KEY(chatId), draft);
  },

  /**
   * Load a draft for a specific chat.
   */
  async getDraft(chatId) {
    return window.sessionStorage.getItem(SESSION_DRAFT_KEY(chatId)) || '';
  },

  /**
   * Save a recently used room.
   */
  async saveRecentRoom(room) {
    const existingRooms = readSessionJson(SESSION_RECENT_ROOMS_KEY, []);
    const nextRooms = [room, ...existingRooms.filter((existingRoom) => existingRoom.id !== room.id)].slice(0, 8);
    writeSessionJson(SESSION_RECENT_ROOMS_KEY, nextRooms);
  },

  /**
   * Get recently used rooms.
   */
  async getRecentRooms() {
    return readSessionJson(SESSION_RECENT_ROOMS_KEY, []);
  },

  /**
   * Clear transient session data while leaving any reserved identity intact.
   */
  async clearSessionData() {
    clearSessionNamespace();
  },

  /**
   * Clear all local data
   */
  async clearAll() {
    clearSessionNamespace();
    const allKeys = await keys();
    for (const key of allKeys) {
      await del(key);
    }
  }
};
