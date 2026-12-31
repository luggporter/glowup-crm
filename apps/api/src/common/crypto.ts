import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from 'crypto';

const VERSION = 'v1';

function deriveKey(envName: string, fallback: string): Buffer {
  const raw = process.env[envName] ?? fallback;
  return createHash('sha256').update(raw).digest();
}

function encKey(): Buffer {
  return deriveKey('LEAD_ENC_KEY', 'glowup-local-dev-lead-enc-key');
}

function hmacKey(): Buffer {
  return deriveKey('LEAD_HMAC_KEY', 'glowup-local-dev-lead-hmac-key');
}

export function encryptPii(
  plaintext: string | null | undefined,
): string | null {
  const value = plaintext ?? '';
  if (value === '') return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encKey(), iv);
  const ct = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    VERSION,
    iv.toString('base64'),
    ct.toString('base64'),
    tag.toString('base64'),
  ].join(':');
}

export function decryptPii(enc: string | null | undefined): string | null {
  if (!enc) return null;
  const parts = enc.split(':');
  if (parts.length !== 4 || parts[0] !== VERSION) return null;
  try {
    const iv = Buffer.from(parts[1], 'base64');
    const ct = Buffer.from(parts[2], 'base64');
    const tag = Buffer.from(parts[3], 'base64');
    const decipher = createDecipheriv('aes-256-gcm', encKey(), iv);
    decipher.setAuthTag(tag);
    const pt = Buffer.concat([decipher.update(ct), decipher.final()]);
    return pt.toString('utf8');
  } catch {
    return null;
  }
}

export function normalizeEmail(
  value: string | null | undefined,
): string | null {
  const v = (value ?? '').trim().toLowerCase();
  return v === '' ? null : v;
}

export function normalizePhone(
  value: string | null | undefined,
): string | null {
  const v = (value ?? '').replace(/\D/g, '');
  return v === '' ? null : v;
}

export function piiHash(normalized: string | null | undefined): string | null {
  if (!normalized) return null;
  return createHmac('sha256', hmacKey()).update(normalized).digest('hex');
}

export function maskEmail(value: string | null | undefined): string | null {
  if (!value) return null;
  const at = value.indexOf('@');
  if (at <= 0) return maskGeneric(value);
  const local = value.slice(0, at);
  const domain = value.slice(at);
  const head = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${head}***${domain}`;
}

export function maskPhone(value: string | null | undefined): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 4) return '*'.repeat(digits.length);
  let seen = 0;
  return value
    .split('')
    .map((ch) => {
      if (!/\d/.test(ch)) return ch;
      seen += 1;
      return seen > digits.length - 4 ? ch : '*';
    })
    .join('');
}

export function maskName(value: string | null | undefined): string | null {
  if (!value) return null;
  const chars = [...value.trim()];
  if (chars.length <= 1) return '*';
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${'*'.repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}

function maskGeneric(value: string): string {
  const chars = [...value];
  if (chars.length <= 1) return '*';
  return `${chars[0]}${'*'.repeat(chars.length - 1)}`;
}
