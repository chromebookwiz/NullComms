import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable } from '../lib/http.js';
import { getRedis } from '../lib/redis.js';
import { normalizeUsername, presenceKey } from '../lib/identity.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const redis = getRedis();

  if (!redis) {
    return serviceUnavailable(res);
  }

  const body = await readJsonBody(req);
  const username = normalizeUsername(body.username);
  const sessionId = String(body.sessionId || '').trim();

  if (!username || !sessionId) {
    return badRequest(res, 'username and sessionId are required.');
  }

  const key = presenceKey(username);
  const existingPresence = await redis.get(key);

  if (existingPresence?.sessionId === sessionId) {
    await Promise.all([
      redis.del(key),
      redis.srem('presence:index', username),
    ]);
  }

  return sendJson(res, 200, { ok: true });
}
