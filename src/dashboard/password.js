// Dashboard password handling.
// A non-empty DASHBOARD_PASSWORD in .env is authoritative. This lets hosting
// owners recover dashboard access by changing .env and restarting, without
// deleting the SQLite database or WhatsApp session.
import crypto from 'node:crypto';
import { safeEqual } from '../webhook/verifySignature.js';

const KEY = 'dashboard_password';
export const MIN_LENGTH = 8;
const derive = (pw, salt) => crypto.scryptSync(pw, salt, 64);

export const storedHash = (settings) => settings.get(KEY) || '';
export const clearPassword = (settings) => settings.delete(KEY);

export function setPassword(settings, pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  settings.set(KEY, `${salt}:${derive(pw, salt).toString('hex')}`);
}

export function checkPassword({ env, settings }, pw) {
  // Environment override prevents an old DB hash from locking out the owner.
  if (env.DASHBOARD_PASSWORD) {
    return safeEqual(pw, env.DASHBOARD_PASSWORD);
  }

  const saved = storedHash(settings);
  if (!saved) return safeEqual(pw, env.ADMIN_API_TOKEN);
  const [salt, hash] = saved.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  return expected.length === 64 && crypto.timingSafeEqual(derive(pw, salt), expected);
}
