import crypto from 'node:crypto';

const SESSION_COOKIE_NAME = 'ontimely_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getAuthSecret() {
  const configured = process.env.AUTH_SECRET || process.env.SESSION_SECRET;
  if (configured) return configured;

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    const err = new Error('AUTH_SECRET environment variable is not configured.');
    err.statusCode = 500;
    err.code = 'AUTH_UNCONFIGURED';
    throw err;
  }

  return 'ontimely-local-dev-secret-change-in-production';
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const [, salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');

  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function hashCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

function toBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function signToken(payload, ttlSeconds = SESSION_MAX_AGE_SECONDS) {
  const secret = getAuthSecret();
  const body = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  };
  const encoded = toBase64Url(JSON.stringify(body));
  const sig = toBase64Url(
    crypto.createHmac('sha256', secret).update(encoded).digest()
  );
  return `${encoded}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  const secret = getAuthSecret();
  const expectedSig = toBase64Url(
    crypto.createHmac('sha256', secret).update(encoded).digest()
  );

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(fromBase64Url(encoded));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}

export function extractAuthToken(req) {
  const authHeader = req.headers?.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookies = parseCookies(req.headers?.cookie || '');
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function buildSessionCookie(token, req) {
  const isSecure =
    Boolean(process.env.VERCEL) ||
    process.env.NODE_ENV === 'production' ||
    req.headers?.['x-forwarded-proto'] === 'https';

  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`
  ];

  if (isSecure) {
    parts.push('Secure');
  }

  return parts.join('; ');
}

export function buildClearSessionCookie(req) {
  const isSecure =
    Boolean(process.env.VERCEL) ||
    process.env.NODE_ENV === 'production' ||
    req.headers?.['x-forwarded-proto'] === 'https';

  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];

  if (isSecure) {
    parts.push('Secure');
  }

  return parts.join('; ');
}

export function sanitizeProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name || '',
    email: row.email,
    avatar_url: row.avatar_url || '',
    year_of_study: row.year_of_study || null,
    current_semester: row.current_semester || null,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}
