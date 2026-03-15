import { methodNotAllowed, sendJson, serviceUnavailable } from './lib/http.js';
import { getRedis } from './lib/redis.js';
import { presenceKey } from './lib/identity.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const redis = getRedis();

  if (!redis) {
    return serviceUnavailable(res);
  }

  const usernames = await redis.smembers('presence:index');
  const uniqueUsernames = [...new Set((usernames || []).map((username) => String(username || '').trim()).filter(Boolean))];
  const presenceRecords = await Promise.all(uniqueUsernames.map((username) => redis.get(presenceKey(username))));

  const onlineUsers = [];
  const staleUsers = [];

  presenceRecords.forEach((presence, index) => {
    if (presence && presence.username && presence.publicKey) {
      onlineUsers.push(presence);
    } else {
      staleUsers.push(uniqueUsernames[index]);
    }
  });

  if (staleUsers.length) {
    await redis.srem('presence:index', ...staleUsers);
  }

  onlineUsers.sort((leftUser, rightUser) => {
    const leftSeen = leftUser.lastSeen || 0;
    const rightSeen = rightUser.lastSeen || 0;

    if (rightSeen !== leftSeen) {
      return rightSeen - leftSeen;
    }

    return String(leftUser.username).localeCompare(String(rightUser.username));
  });

  return sendJson(res, 200, { users: onlineUsers });
}
