import { PRESENCE_TTL_SECONDS } from '../lib/constants.js';
import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable } from '../lib/http.js';
import { getRedis } from '../lib/redis.js';
import {
  isValidUsername,
  normalizeUsername,
  presenceKey,
  reservationKey,
} from '../lib/identity.js';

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
  const publicKey = String(body.publicKey || '').trim();
  const reservationToken = String(body.reservationToken || '').trim();

  if (!isValidUsername(username)) {
    return badRequest(res, 'A valid username is required.');
  }

  if (!sessionId || !publicKey) {
    return badRequest(res, 'sessionId and publicKey are required.');
  }

  const [reservation, existingPresence] = await Promise.all([
    redis.get(reservationKey(username)),
    redis.get(presenceKey(username)),
  ]);

  if (reservation && reservation.reservationToken !== reservationToken) {
    return sendJson(res, 403, { error: 'This identity is reserved. Restore it with email and password first.' });
  }

  if (
    existingPresence &&
    existingPresence.sessionId !== sessionId
  ) {
    return sendJson(res, 409, { error: 'This identity is already active in another session.' });
  }

  const presence = {
    username,
    publicKey,
    createdAt: Number(body.createdAt || Date.now()),
    lastSeen: Date.now(),
    sessionId,
    isReserved: Boolean(reservation),
  };

  await Promise.all([
    redis.set(presenceKey(username), presence, { ex: PRESENCE_TTL_SECONDS }),
    redis.sadd('presence:index', username),
  ]);

  return sendJson(res, 200, { ok: true, presence });
}
