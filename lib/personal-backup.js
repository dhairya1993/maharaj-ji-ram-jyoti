import { sanitizeJaapState } from './jaap.js';
import { sanitizeWallEntry } from './phase-four.js';

export const PERSONAL_BACKUP_FORMAT = 'MRJ-PERSONAL-BACKUP-V1';
export const PERSONAL_BACKUP_VERSION = 1;
export const MAX_PERSONAL_BACKUP_BYTES = 2 * 1024 * 1024;
export const MAX_PASSPHRASE_LENGTH = 1024;
export const MIN_PASSPHRASE_LENGTH = 12;

const PBKDF2_ITERATIONS = 310000;
const SALT_BYTES = 32;
const IV_BYTES = 12;
export const PERSONAL_BACKUP_KDF = 'PBKDF2-SHA256-HKDF';
const ALLOWED_SANKALP_TARGETS = new Set([27, 54, 108, 216]);
const ALLOWED_ENCRYPTED_ENVELOPE_KEYS = new Set([
  'product',
  'format',
  'version',
  'kdf',
  'salt',
  'iv',
  'ciphertext',
  'hmac',
  'sha256',
]);
const ENCRYPTED_ENVELOPE_MARKERS = ['format', 'version', 'kdf', 'salt', 'iv', 'ciphertext', 'hmac', 'sha256'];

function toBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function fromBase64(value) {
  if (typeof value !== 'string' || !value || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    throw new Error('Corrupted base64 backup field');
  }
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(value, 'base64'));
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualBytes(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function validatePassphrase(passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error('Backup passphrase must be at least 12 characters.');
  }
  if (new TextEncoder().encode(passphrase).length > MAX_PASSPHRASE_LENGTH) {
    throw new Error('Backup passphrase is too long.');
  }
}

async function derivePersonalBackupKeys(passphrase, saltBytes) {
  validatePassphrase(passphrase);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('WebCrypto is unavailable in this environment.');

  const encoded = new TextEncoder().encode(passphrase);
  const baseKey = await subtle.importKey('raw', encoded, 'PBKDF2', false, ['deriveBits']);
  const masterBits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: PBKDF2_ITERATIONS },
    baseKey,
    256,
  );
  const hkdfKey = await subtle.importKey('raw', masterBits, 'HKDF', false, ['deriveKey']);

  const encKey = await subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: saltBytes,
      info: new TextEncoder().encode('mrj-personal-aes-256-gcm-v1'),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );

  const hmacKey = await subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: saltBytes,
      info: new TextEncoder().encode('mrj-personal-hmac-sha256-v1'),
    },
    hkdfKey,
    { name: 'HMAC', hash: 'SHA-256', length: 256 },
    false,
    ['sign', 'verify'],
  );

  return { encKey, hmacKey };
}

function buildCanonicalAad(format, version, saltB64, ivB64) {
  return new TextEncoder().encode(`${format}|${version}|${saltB64}|${ivB64}`);
}

function concatBytes(...arrays) {
  const total = arrays.reduce((sum, item) => sum + item.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const item of arrays) {
    out.set(item, offset);
    offset += item.length;
  }
  return out;
}

/**
 * Encrypts a personal devotional export using PBKDF2-SHA256 + HKDF independent subkeys
 * (AES-256-GCM with AAD binding + Encrypt-then-MAC HMAC-SHA256 + SHA-256 digest).
 *
 * @param {unknown} exportPayload
 * @param {string} passphrase
 * @returns {Promise<string>}
 */
export async function encryptPersonalBackup(exportPayload, passphrase) {
  const serialized = JSON.stringify(exportPayload);
  const plaintextBytes = new TextEncoder().encode(serialized);
  if (plaintextBytes.length === 0 || plaintextBytes.length > MAX_PERSONAL_BACKUP_BYTES) {
    throw new Error('Personal backup payload exceeds maximum supported size.');
  }

  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const saltB64 = toBase64(salt);
  const ivB64 = toBase64(iv);
  const aad = buildCanonicalAad(PERSONAL_BACKUP_FORMAT, PERSONAL_BACKUP_VERSION, saltB64, ivB64);

  const { encKey, hmacKey } = await derivePersonalBackupKeys(passphrase, salt);
  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aad },
    encKey,
    plaintextBytes,
  );
  const ciphertextBytes = new Uint8Array(cipherBuffer);
  const macInput = concatBytes(aad, ciphertextBytes);
  const hmacBytes = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', hmacKey, macInput));
  const digestBytes = new Uint8Array(
    await globalThis.crypto.subtle.digest('SHA-256', concatBytes(macInput, hmacBytes)),
  );

  return JSON.stringify(
    {
      product: 'Maharaj Ji Ram Jyoti',
      format: PERSONAL_BACKUP_FORMAT,
      version: PERSONAL_BACKUP_VERSION,
      kdf: PERSONAL_BACKUP_KDF,
      salt: saltB64,
      iv: ivB64,
      ciphertext: toBase64(ciphertextBytes),
      hmac: toBase64(hmacBytes),
      sha256: toHex(digestBytes),
    },
    null,
    2,
  );
}

/**
 * Sanitizes a parsed personal backup payload (legacy v1 or decrypted encrypted v1)
 * while omitting credentials, unknown keys, and oversized histories.
 *
 * @param {unknown} raw
 */
export function sanitizeRestoredPersonalBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid backup data structure.');
  }
  const value = /** @type {Record<string, unknown>} */ (raw);
  if (
    value.format !== undefined ||
    value.version !== undefined ||
    value.kdf !== undefined ||
    value.salt !== undefined ||
    value.iv !== undefined ||
    value.ciphertext !== undefined ||
    value.hmac !== undefined ||
    value.sha256 !== undefined
  ) {
    throw new Error('Ambiguous format metadata in backup payload.');
  }
  if (value.product !== 'Maharaj Ji Ram Jyoti' || value.exportVersion !== 1) {
    throw new Error('Unsupported personal backup format or version.');
  }
  if (!value.jaap || typeof value.jaap !== 'object' || Array.isArray(value.jaap)) {
    throw new Error('Backup payload is missing required Jaap data.');
  }
  const rawJaap = /** @type {Record<string, unknown>} */ (value.jaap);
  if (typeof rawJaap.totalJaap !== 'number' || !Number.isSafeInteger(rawJaap.totalJaap) || rawJaap.totalJaap < 0) {
    throw new Error('Backup payload has invalid Jaap total.');
  }

  const jaap = sanitizeJaapState(value.jaap);

  let localSankalp = null;
  const rawSankalpContainer = value.sankalp && typeof value.sankalp === 'object'
    ? /** @type {Record<string, unknown>} */ (value.sankalp)
    : null;
  const candidatePlan = rawSankalpContainer?.local && typeof rawSankalpContainer.local === 'object'
    ? /** @type {Record<string, unknown>} */ (rawSankalpContainer.local)
    : null;
  if (
    candidatePlan &&
    typeof candidatePlan.startDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidatePlan.startDate) &&
    ALLOWED_SANKALP_TARGETS.has(Number(candidatePlan.dailyTarget))
  ) {
    const baseCount = Number(candidatePlan.baselineDailyCount);
    localSankalp = {
      startDate: candidatePlan.startDate,
      dailyTarget: Number(candidatePlan.dailyTarget),
      createdAt: typeof candidatePlan.createdAt === 'string' ? candidatePlan.createdAt : new Date().toISOString(),
      baselineDailyCount: Number.isSafeInteger(baseCount) && baseCount >= 0 ? baseCount : 0,
    };
  }

  const wallContainer = value.wallSubmissions && typeof value.wallSubmissions === 'object'
    ? /** @type {Record<string, unknown>} */ (value.wallSubmissions)
    : null;
  const rawLocalWall = Array.isArray(wallContainer?.local) ? wallContainer.local : [];
  const localWall = [];
  for (const item of rawLocalWall.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const entry = /** @type {Record<string, unknown>} */ (item);
    const cleanText = sanitizeWallEntry(entry.text);
    if (!cleanText) continue;
    localWall.push({
      id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.slice(0, 64) : globalThis.crypto.randomUUID(),
      text: cleanText,
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date().toISOString(),
    });
  }

  return {
    exportVersion: 1,
    jaap,
    localSankalp,
    localWall,
  };
}

/**
 * Parses and verifies either a legacy plaintext v1 backup OR an authenticated
 * MRJ-PERSONAL-BACKUP-V1 encrypted backup (verifying SHA-256 and HMAC before decrypting).
 *
 * @param {string} rawText
 * @param {string} [passphrase]
 */
export async function importPersonalBackupContent(rawText, passphrase = '') {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Backup file is empty.');
  }
  if (new TextEncoder().encode(rawText).length > MAX_PERSONAL_BACKUP_BYTES * 2) {
    throw new Error('Backup file exceeds maximum supported size limit.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup file structure.');
  }

  const envelope = /** @type {Record<string, unknown>} */ (parsed);

  const hasEncryptedMarkers = ENCRYPTED_ENVELOPE_MARKERS.some((key) => envelope[key] !== undefined);

  // Route encrypted envelopes strictly first so injected legacy keys like `exportVersion`
  // can never bypass cryptographic integrity verification.
  if (envelope.format === PERSONAL_BACKUP_FORMAT || hasEncryptedMarkers) {
    if (envelope.format !== PERSONAL_BACKUP_FORMAT) {
      throw new Error('Unsupported or missing encrypted backup format.');
    }
    if (envelope.exportVersion !== undefined) {
      throw new Error('Ambiguous backup format: encrypted envelope must not contain exportVersion.');
    }
    if (envelope.product !== 'Maharaj Ji Ram Jyoti') {
      throw new Error('Unsupported backup product metadata.');
    }
    if (envelope.version !== PERSONAL_BACKUP_VERSION) {
      throw new Error('Unsupported encrypted backup version.');
    }
    if (envelope.kdf !== PERSONAL_BACKUP_KDF) {
      throw new Error('Unsupported encrypted backup KDF metadata.');
    }
    for (const key of Object.keys(envelope)) {
      if (!ALLOWED_ENCRYPTED_ENVELOPE_KEYS.has(key)) {
        throw new Error('Unsupported metadata field in encrypted backup envelope.');
      }
    }
  } else if (envelope.exportVersion !== undefined) {
    if (envelope.exportVersion !== 1) {
      throw new Error('Unsupported personal backup format or version.');
    }
    return sanitizeRestoredPersonalBackup(envelope);
  } else {
    throw new Error('Unrecognized or missing personal backup format.');
  }

  if (typeof envelope.sha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(envelope.sha256)) {
    throw new Error('Invalid backup checksum metadata.');
  }

  const salt = fromBase64(envelope.salt);
  const iv = fromBase64(envelope.iv);
  const ciphertextBytes = fromBase64(envelope.ciphertext);
  const hmacBytes = fromBase64(envelope.hmac);

  if (salt.length !== SALT_BYTES || iv.length !== IV_BYTES || hmacBytes.length !== 32 || ciphertextBytes.length < 17) {
    throw new Error('Truncated or malformed encrypted backup envelope.');
  }

  const aad = buildCanonicalAad(PERSONAL_BACKUP_FORMAT, PERSONAL_BACKUP_VERSION, String(envelope.salt), String(envelope.iv));
  const macInput = concatBytes(aad, ciphertextBytes);
  const actualDigest = new Uint8Array(
    await globalThis.crypto.subtle.digest('SHA-256', concatBytes(macInput, hmacBytes)),
  );
  const expectedDigest = new Uint8Array(32);
  for (let i = 0; i < 32; i += 1) {
    expectedDigest[i] = parseInt(envelope.sha256.slice(i * 2, i * 2 + 2), 16);
  }
  if (!timingSafeEqualBytes(actualDigest, expectedDigest)) {
    throw new Error('Backup SHA-256 checksum verification failed.');
  }

  const { encKey, hmacKey } = await derivePersonalBackupKeys(passphrase, salt);
  const expectedHmac = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', hmacKey, macInput));
  if (!timingSafeEqualBytes(hmacBytes, expectedHmac)) {
    throw new Error('Backup integrity check failed (incorrect passphrase or tampered ciphertext).');
  }

  let decryptedBuffer;
  try {
    decryptedBuffer = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: aad },
      encKey,
      ciphertextBytes,
    );
  } catch {
    throw new Error('Backup decryption failed (incorrect passphrase or altered metadata).');
  }

  const decodedJson = new TextDecoder().decode(decryptedBuffer);
  let inner;
  try {
    inner = JSON.parse(decodedJson);
  } catch {
    throw new Error('Decrypted backup payload is not valid JSON.');
  }
  return sanitizeRestoredPersonalBackup(inner);
}

/**
 * Parses, decrypts, and validates a backup before prompting for overwrite confirmation
 * when existing local Jaap, Sankalp, or Ram Naam Wall data would be replaced.
 *
 * @param {{
 *   rawText: string,
 *   passphrase?: string,
 *   storage: Pick<Storage, 'getItem' | 'setItem'>,
 *   confirmOverwrite?: () => boolean,
 *   currentJaapTotal?: number,
 *   jaapKey?: string,
 *   sankalpKey?: string,
 *   wallKey?: string,
 * }} input
 */
export async function executePersonalBackupRestore({
  rawText,
  passphrase = '',
  storage,
  confirmOverwrite,
  currentJaapTotal = 0,
  jaapKey = 'maharaj-ji-ram-jyoti-jaap-v1',
  sankalpKey = 'mrj-40-day-sankalp-v1',
  wallKey = 'mrj-ram-naam-wall-v1',
}) {
  const restored = await importPersonalBackupContent(rawText, passphrase);

  let hasLocalJaap = currentJaapTotal > 0;
  let hasLocalSankalp = false;
  let hasLocalWall = false;
  try {
    const parsedJaap = JSON.parse(storage.getItem(jaapKey) || 'null');
    if (parsedJaap && typeof parsedJaap === 'object' && Number(parsedJaap.totalJaap) > 0) {
      hasLocalJaap = true;
    }
  } catch {
    /* Ignore malformed existing storage while checking overwrite safety. */
  }
  try {
    hasLocalSankalp = Boolean(JSON.parse(storage.getItem(sankalpKey) || 'null'));
  } catch {
    hasLocalSankalp = false;
  }
  try {
    const parsedWall = JSON.parse(storage.getItem(wallKey) || '[]');
    hasLocalWall = Array.isArray(parsedWall) && parsedWall.length > 0;
  } catch {
    hasLocalWall = false;
  }

  if ((hasLocalJaap || hasLocalSankalp || hasLocalWall) && confirmOverwrite && !confirmOverwrite()) {
    return { status: 'cancelled', restored: null };
  }

  storage.setItem(jaapKey, JSON.stringify(restored.jaap));
  storage.setItem(sankalpKey, JSON.stringify(restored.localSankalp));
  storage.setItem(wallKey, JSON.stringify(restored.localWall));
  return { status: 'restored', restored };
}
