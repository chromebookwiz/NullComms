import Gun from 'gun';
import 'gun/sea';

// Initialize Gun with some public relays for better connectivity
// In a production app, you'd want to host your own relays.
const gun = Gun({
  peers: [
    'https://gun-manhattan.herokuapp.com/gun',
    'https://peer.wall.org:443/gun',
    'https://gun-us-west.herokuapp.com/gun',
    'https://gun-eu.herokuapp.com/gun'
  ]
});

export const P2PService = {
  instance: gun,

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
  registerUser(username, publicKey) {
    gun.get('nullcomms').get('users').get(username).put({
      publicKey,
      lastSeen: Date.now()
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
  }
};
