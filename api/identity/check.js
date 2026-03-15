import { badRequest, methodNotAllowed, sendJson, serviceUnavailable } from '../lib/http.js';
import { getRedis } from '../lib/redis.js';
import {
  isValidUsername,
  normalizeUsername,
  presenceKey,
  reservationKey,
} from '../lib/identity.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const redis = getRedis();

  if (!redis) {
    return serviceUnavailable(res);
  }

  const username = normalizeUsername(req.query.username);

  if (!isValidUsername(username)) {
    return badRequest(res, 'Usernames must be 3-32 characters using lowercase letters, numbers, underscores, or dashes.');
  }

  const [reservation, presence] = await Promise.all([
    redis.get(reservationKey(username)),
    redis.get(presenceKey(username)),
  ]);

  return sendJson(res, 200, {
    username,
    available: !reservation && !presence,
    reserved: Boolean(reservation),
    online: Boolean(presence),
  });
}
