import { badRequest, methodNotAllowed, readJsonBody, sendJson, serviceUnavailable } from '../lib/http.js';
import { getRedis } from '../lib/redis.js';
import {
  createPasswordHash,
  createReservationToken,
  isValidEmail,
  isValidUsername,
  maskEmail,
  normalizeEmail,
  normalizeUsername,
  reservationEmailKey,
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
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  const bundle = body.bundle;
  const publicKey = String(body.publicKey || '').trim();
  const createdAt = Number(body.createdAt || Date.now());

  if (!isValidUsername(username)) {
    return badRequest(res, 'A valid username is required.');
  }

  if (!isValidEmail(email)) {
    return badRequest(res, 'A valid email is required to reserve an identity.');
  }

  if (password.length < 8) {
    return badRequest(res, 'Passwords must be at least 8 characters long.');
  }

  if (!bundle || !bundle.ciphertext || !bundle.iv || !bundle.salt) {
    return badRequest(res, 'An encrypted identity bundle is required.');
  }

  const [existingReservation, existingEmailOwner] = await Promise.all([
    redis.get(reservationKey(username)),
    redis.get(reservationEmailKey(email)),
  ]);

  if (existingReservation) {
    return sendJson(res, 409, { error: 'That identity is already reserved.' });
  }

  if (existingEmailOwner) {
    return sendJson(res, 409, { error: 'That email is already linked to another reserved identity.' });
  }

  const passwordRecord = createPasswordHash(password);
  const reservationToken = createReservationToken();
  const record = {
    username,
    email,
    passwordHash: passwordRecord.hash,
    passwordSalt: passwordRecord.salt,
    reservationToken,
    bundle,
    publicKey,
    createdAt,
    reservedAt: Date.now(),
    updatedAt: Date.now(),
  };

  await Promise.all([
    redis.set(reservationKey(username), record),
    redis.set(reservationEmailKey(email), username),
  ]);

  return sendJson(res, 200, {
    ok: true,
    reservationToken,
    username,
    reservedEmail: maskEmail(email),
  });
}
