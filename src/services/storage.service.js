import { get, set, del, keys } from 'idb-keyval';

export const StorageService = {
  /**
   * Save user identity (PGP keys, username, email)
   */
  async saveIdentity(identity) {
    await set('identity', identity);
  },

  /**
   * Get user identity
   */
  async getIdentity() {
    return await get('identity');
  },

  /**
   * Save a message locally
   */
  async saveMessage(chatId, message) {
    const existingMessages = await get(`messages_${chatId}`) || [];
    existingMessages.push(message);
    await set(`messages_${chatId}`, existingMessages);
  },

  /**
   * Get messages for a specific chat
   */
  async getMessages(chatId) {
    return await get(`messages_${chatId}`) || [];
  },

  /**
   * Save a draft
   */
  async saveDraft(chatId, draft) {
    await set(`draft_${chatId}`, draft);
  },

  /**
   * Load a draft for a specific chat.
   */
  async getDraft(chatId) {
    return (await get(`draft_${chatId}`)) || '';
  },

  /**
   * Save a recently used room.
   */
  async saveRecentRoom(room) {
    const existingRooms = await get('recent_rooms') || [];
    const nextRooms = [room, ...existingRooms.filter((existingRoom) => existingRoom.id !== room.id)].slice(0, 8);
    await set('recent_rooms', nextRooms);
  },

  /**
   * Get recently used rooms.
   */
  async getRecentRooms() {
    return (await get('recent_rooms')) || [];
  },

  /**
   * Clear all local data
   */
  async clearAll() {
    const allKeys = await keys();
    for (const key of allKeys) {
      await del(key);
    }
  }
};
