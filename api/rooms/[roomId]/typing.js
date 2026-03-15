import { TYPING_TTL_SECONDS } from '../../lib/constants.js';
import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable } from '../../lib/http.js';
import { getRedis } from '../../lib/redis.js';
import { roomTypingKey } from '../../lib/identity.js';

export default async function handler(req, res) {
  const redis = getRedis();

  if (!redis) {
    return serviceUnavailable(res);
  }

  const roomId = String(req.query.roomId || '').trim();

  if (!roomId) {
    return badRequest(res, 'roomId is required.');
  }

  const indexKey = `room:${roomId}:typing:index`;

  if (req.method === 'GET') {
    const usernames = await redis.smembers(indexKey);
    const uniqueUsernames = [...new Set((usernames || []).map((username) => String(username || '').trim()).filter(Boolean))];
    const states = await Promise.all(uniqueUsernames.map((username) => redis.get(roomTypingKey(roomId, username))));
    const activeUsers = [];
    const staleUsers = [];

    states.forEach((state, index) => {
      if (state && state.isTyping) {
        activeUsers.push(uniqueUsernames[index]);
      } else {
        staleUsers.push(uniqueUsernames[index]);
      }
    });

    if (staleUsers.length) {
      await redis.srem(indexKey, ...staleUsers);
    }

    return sendJson(res, 200, { usernames: activeUsers });
  }

  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['GET', 'POST']);
  }

  const body = await readJsonBody(req);
  const username = String(body.username || '').trim().toLowerCase();
  const isTyping = Boolean(body.isTyping);

  if (!username) {
    return badRequest(res, 'username is required.');
  }

  const typingStateKey = roomTypingKey(roomId, username);

  if (!isTyping) {
    await Promise.all([
      redis.del(typingStateKey),
      redis.srem(indexKey, username),
    ]);

    return sendJson(res, 200, { ok: true, usernames: [] });
  }

  await Promise.all([
    redis.set(typingStateKey, { username, isTyping: true, updatedAt: Date.now() }, { ex: TYPING_TTL_SECONDS }),
    redis.sadd(indexKey, username),
    redis.expire(indexKey, TYPING_TTL_SECONDS * 3),
  ]);

  return sendJson(res, 200, { ok: true });
}