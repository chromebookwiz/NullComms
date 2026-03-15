import { MAX_SIGNALS, SIGNAL_TTL_SECONDS } from '../../lib/constants.js';
import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable } from '../../lib/http.js';
import { getRedis } from '../../lib/redis.js';
import { createRecordId, roomSignalsKey } from '../../lib/identity.js';

function parsePayload(item) {
  if (!item) {
    return null;
  }

  if (typeof item === 'string') {
    return JSON.parse(item);
  }

  return item;
}

export default async function handler(req, res) {
  const redis = getRedis();

  if (!redis) {
    return serviceUnavailable(res);
  }

  const roomId = String(req.query.roomId || '').trim();

  if (!roomId) {
    return badRequest(res, 'roomId is required.');
  }

  const key = roomSignalsKey(roomId);

  if (req.method === 'GET') {
    const records = await redis.lrange(key, 0, MAX_SIGNALS - 1);
    const signals = (records || [])
      .map(parsePayload)
      .filter(Boolean)
      .reverse()
      .sort((leftSignal, rightSignal) => (leftSignal.timestamp || 0) - (rightSignal.timestamp || 0));

    return sendJson(res, 200, { signals });
  }

  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['GET', 'POST']);
  }

  const body = await readJsonBody(req);
  const signal = body.signal;

  if (!signal || !signal.sender || !signal.type) {
    return badRequest(res, 'A signaling payload is required.');
  }

  const record = {
    ...signal,
    id: signal.id || createRecordId('sig'),
    timestamp: Number(signal.timestamp || Date.now()),
  };

  await Promise.all([
    redis.lpush(key, JSON.stringify(record)),
    redis.ltrim(key, 0, MAX_SIGNALS - 1),
    redis.expire(key, SIGNAL_TTL_SECONDS),
  ]);

  return sendJson(res, 200, { ok: true, id: record.id, signal: record });
}
