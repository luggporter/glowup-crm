import { createHash } from 'crypto';

export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const salt = process.env.IP_HASH_SALT ?? 'glowup-local-dev-salt';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}
