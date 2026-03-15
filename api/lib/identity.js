import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

export function normalizeUsername(username) {
  return String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidUsername(username) {
  return /^[a-z0-9_-]{3,32}$/.test(username);
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function createReservationToken() {
  return randomBytes(32).toString('hex');
}

export function createRecordId(prefix) {
  return `${prefix}_${randomUUID()}`;
}

export function createPasswordHash(password, salt = randomBytes(16).toString('hex')) {
  return {
    salt,
    hash: scryptSync(password, salt, 64).toString('hex'),
  };
}

export function verifyPassword(password, salt, expectedHash) {
  const derived = Buffer.from(scryptSync(password, salt, 64).toString('hex'), 'utf8');
  const expected = Buffer.from(String(expectedHash || ''), 'utf8');

  if (derived.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(derived, expected);
}

export function reservationKey(username) {
  return `reservation:username:${username}`;
}

export function reservationEmailKey(email) {
  return `reservation:email:${email}`;
}

export function presenceKey(username) {
  return `presence:${username}`;
}

export function roomMessagesKey(roomId) {
  return `room:${roomId}:messages`;
}

export function roomSignalsKey(roomId) {
  return `room:${roomId}:signals`;
}

export function roomTypingKey(roomId, username) {
  return `room:${roomId}:typing:${username}`;
}

export function userRoomsKey(username) {
  return `user:${username}:rooms`;
}

export function maskEmail(email) {
  const normalized = normalizeEmail(email);
  const [localPart = '', domain = ''] = normalized.split('@');

  if (!localPart || !domain) {
    return '';
  }

  const head = localPart.slice(0, 2);
  return `${head}${'*'.repeat(Math.max(localPart.length - 2, 1))}@${domain}`;
}
