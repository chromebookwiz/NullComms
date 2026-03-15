import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable, unauthorized } from '../lib/http.js';
import { getRedis } from '../lib/redis.js';
import {
  isValidEmail,
  maskEmail,
  normalizeEmail,
  reservationEmailKey,
  reservationKey,
  verifyPassword,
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
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');

  if (!isValidEmail(email)) {
    return badRequest(res, 'A valid email is required.');
  }

  if (!password) {
    return badRequest(res, 'Password is required.');
  }

  const username = await redis.get(reservationEmailKey(email));

  if (!username) {
    return unauthorized(res, 'No reserved identity matches that email and password.');
  }

  const reservation = await redis.get(reservationKey(username));

  if (!reservation || !verifyPassword(password, reservation.passwordSalt, reservation.passwordHash)) {
    return unauthorized(res, 'No reserved identity matches that email and password.');
  }

  return sendJson(res, 200, {
    ok: true,
    username: reservation.username,
    reservationToken: reservation.reservationToken,
    reservedEmail: maskEmail(reservation.email),
    bundle: reservation.bundle,
  });
}
