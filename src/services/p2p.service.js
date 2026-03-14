import Gun from 'gun';
import 'gun/sea';

const configuredPeers = (import.meta.env.VITE_GUN_PEERS || '')
  .split(',')
  .map((peer) => peer.trim())
  .filter(Boolean);

// Public relay availability changes frequently. Prefer an explicit env var.
const gun = Gun({
  peers: configuredPeers
});

export const P2PService = {
  instance: gun,

  hasConfiguredPeers() {
    return configuredPeers.length > 0;
  },

  getDirectRoomId(userA, userB) {
    const peers = [userA, userB]
      .filter(Boolean)
      .map((value) => value.trim().toLowerCase())
      .sort();

    return `dm__${peers.join('__')}`;
  },

  /**
   * Join a room (or create it)
   */
  joinRoom(roomId) {
    return gun.get('nullcomms').get('rooms').get(roomId);
  },

  /**
   * Send a message to a room
   */
  sendMessage(roomId, message) {
    const room = this.joinRoom(roomId);
    const msgId = Date.now().toString() + Math.random().toString(36).substring(7);
    room.get('messages').get(msgId).put(message);
    return msgId;
  },

  /**
   * Listen for messages in a room
   */
  listenMessages(roomId, callback) {
    const room = this.joinRoom(roomId);
    room.get('messages').map().on((data, id) => {
      if (data) {
        callback({ ...data, id });
      }
    });
  },

  /**
   * Register a username
   */
  registerUser(username, publicKey, profile = {}) {
    gun.get('nullcomms').get('users').get(username).put({
      username,
      email: profile.email || '',
      publicKey,
      createdAt: profile.createdAt || Date.now(),
      lastSeen: Date.now()
    });
  },

  /**
   * Listen for public identity records.
   */
  watchUsers(callback) {
    gun.get('nullcomms').get('users').map().on((data, username) => {
      if (!data || !username || !data.publicKey) {
        return;
      }

      callback({
        username,
        email: data.email || '',
        publicKey: data.publicKey,
        createdAt: data.createdAt || null,
        lastSeen: data.lastSeen || null,
      });
    });
  },

  /**
   * Search for a user's public key by username
   */
  async findUser(username) {
    return new Promise((resolve) => {
      gun.get('nullcomms').get('users').get(username).once((data) => {
        resolve(data);
      });
    });
  },
  /**
   * Send a signaling message for WebRTC.
   */
  sendSignal(roomId, data) {
    const room = this.joinRoom(roomId);
    room.get('signals').get(data.sender).put(data);
  },

  /**
   * Listen for signaling messages.
   */
  listenSignals(roomId, callback) {
    const room = this.joinRoom(roomId);
    room.get('signals').map().on((data) => {
      if (data && Date.now() - data.timestamp < 30000) { // Only recent signals
        callback(data);
      }
    });
  },

  /**
   * Set typing status.
   */
  setTyping(roomId, username, isTyping) {
    const room = this.joinRoom(roomId);
    room.get('typing').get(username).put(isTyping ? Date.now() : 0);
  },

  /**
   * Listen for typing status.
   */
  listenTyping(roomId, callback) {
    const room = this.joinRoom(roomId);
    room.get('typing').map().on((status, username) => {
      // If status is a timestamp within the last 3 seconds, they are typing
      const isTyping = status && (Date.now() - status < 3000);
      callback(username, isTyping);
    });
  }
};
