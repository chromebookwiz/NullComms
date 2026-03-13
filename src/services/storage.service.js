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
   * Clear all local data
   */
  async clearAll() {
    const allKeys = await keys();
    for (const key of allKeys) {
      await del(key);
    }
  }
};
