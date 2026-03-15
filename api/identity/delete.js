import { MAX_MESSAGES, MESSAGE_TTL_SECONDS } from '../lib/constants.js';
import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable, unauthorized } from '../lib/http.js';
import { getRedis } from '../lib/redis.js';
import {
  normalizeUsername,
  presenceKey,
  reservationEmailKey,
  reservationKey,
  roomMessagesKey,
  userRoomsKey,
} from '../lib/identity.js';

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
  const reservationToken = String(body.reservationToken || '').trim();

  if (!username || !sessionId) {
    return badRequest(res, 'username and sessionId are required.');
  }

  const [presence, reservation] = await Promise.all([
    redis.get(presenceKey(username)),
    redis.get(reservationKey(username)),
  ]);

  if (presence?.sessionId && presence.sessionId !== sessionId) {
    return unauthorized(res, 'This identity is active in another session.');
  }

  if (reservation && reservation.reservationToken !== reservationToken) {
    return unauthorized(res, 'Reservation token is invalid.');
  }

  const authoredRooms = await redis.smembers(userRoomsKey(username));

  for (const roomId of authoredRooms || []) {
    const normalizedRoomId = String(roomId || '').trim();

    if (!normalizedRoomId) {
      continue;
    }

    const roomKey = roomMessagesKey(normalizedRoomId);
    const records = await redis.lrange(roomKey, 0, MAX_MESSAGES - 1);
    const filteredMessages = (records || [])
      .map(parsePayload)
      .filter(Boolean)
      .filter((message) => message.sender !== username);

    await redis.del(roomKey);

    if (filteredMessages.length) {
      await redis.rpush(roomKey, ...filteredMessages.map((message) => JSON.stringify(message)));
      await redis.expire(roomKey, MESSAGE_TTL_SECONDS);
    }
  }

  const operations = [
    redis.del(presenceKey(username)),
    redis.srem('presence:index', username),
    redis.del(userRoomsKey(username)),
  ];

  if (reservation) {
    operations.push(redis.del(reservationKey(username)));

    if (reservation.email) {
      operations.push(redis.del(reservationEmailKey(reservation.email)));
    }
  }

  await Promise.all(operations);

  return sendJson(res, 200, {
    ok: true,
    deletedReservation: Boolean(reservation),
  });
}
