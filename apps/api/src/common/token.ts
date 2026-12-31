import { randomBytes } from 'crypto';

export function randomToken(prefix = 'tok', bytes = 10): string {
  return `${prefix}_${randomBytes(bytes).toString('hex')}`;
}

export function randomSlug(bytes = 8): string {
  return randomBytes(bytes).toString('hex');
}
