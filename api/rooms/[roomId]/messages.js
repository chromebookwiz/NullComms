import { MAX_MESSAGES, MESSAGE_TTL_SECONDS } from '../../lib/constants.js';
import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable } from '../../lib/http.js';
import { getRedis } from '../../lib/redis.js';
import { createRecordId, roomMessagesKey, userRoomsKey } from '../../lib/identity.js';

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

  const key = roomMessagesKey(roomId);

  if (req.method === 'GET') {
    const records = await redis.lrange(key, 0, MAX_MESSAGES - 1);
    const messages = (records || [])
      .map(parsePayload)
      .filter(Boolean)
      .reverse()
      .sort((leftMessage, rightMessage) => (leftMessage.timestamp || 0) - (rightMessage.timestamp || 0));

    return sendJson(res, 200, { messages });
  }

  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['GET', 'POST']);
  }

  const body = await readJsonBody(req);
  const message = body.message;

  if (!message || !message.sender || !message.signedContent) {
    return badRequest(res, 'A signed message payload is required.');
  }

  const record = {
    ...message,
    id: message.id || createRecordId('msg'),
    timestamp: Number(message.timestamp || Date.now()),
  };

  await Promise.all([
    redis.lpush(key, JSON.stringify(record)),
    redis.ltrim(key, 0, MAX_MESSAGES - 1),
    redis.expire(key, MESSAGE_TTL_SECONDS),
    redis.sadd(userRoomsKey(record.sender), roomId),
    redis.expire(userRoomsKey(record.sender), MESSAGE_TTL_SECONDS),
  ]);

  return sendJson(res, 200, { ok: true, id: record.id, message: record });
}
