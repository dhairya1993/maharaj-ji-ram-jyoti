import crypto from 'node:crypto';

export const BACKUP_ENVELOPE_PREFIX = Buffer.from('MRJBKUP', 'ascii');
export const BACKUP_ENVELOPE_MAGIC = Buffer.from('MRJBKUP1', 'ascii');
export const MAX_BACKUP_BYTES = 64 * 1024 * 1024;
export const MAX_PASSPHRASE_BYTES = 1024;
const SALT_BYTES = 32;
const IV_BYTES = 12;
const GCM_TAG_BYTES = 16;
const HMAC_BYTES = 32;
const HEADER_BYTES = BACKUP_ENVELOPE_MAGIC.length + SALT_BYTES + IV_BYTES;
const MIN_ENVELOPE_BYTES = HEADER_BYTES + GCM_TAG_BYTES + HMAC_BYTES;
const SCRYPT_PARAMS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/**
 * Derives cryptographically independent 256-bit encryption and HMAC authentication keys
 * from a passphrase and random 32-byte salt using scrypt followed by HKDF-SHA256.
 *
 * @param {string} passphrase
 * @param {Buffer} salt
 */
export function deriveBackupSubkeys(passphrase, salt) {
  if (typeof passphrase !== 'string' || passphrase.length < 12) {
    throw new Error('Backup passphrase must be at least 12 characters');
  }
  if (Buffer.byteLength(passphrase, 'utf8') > MAX_PASSPHRASE_BYTES) {
    throw new Error('Backup passphrase exceeds maximum allowed length');
  }
  if (!Buffer.isBuffer(salt) || salt.length !== SALT_BYTES) {
    throw new Error('Invalid backup salt');
  }

  const masterKey = crypto.scryptSync(passphrase, salt, 32, SCRYPT_PARAMS);
  try {
    const encKey = Buffer.from(
      crypto.hkdfSync('sha256', masterKey, salt, Buffer.from('mrj-backup-aes-256-gcm-enc-v1', 'ascii'), 32),
    );
    const hmacKey = Buffer.from(
      crypto.hkdfSync('sha256', masterKey, salt, Buffer.from('mrj-backup-hmac-sha256-auth-v1', 'ascii'), 32),
    );
    return { encKey, hmacKey };
  } finally {
    masterKey.fill(0);
  }
}

/** @param {Buffer} data */
export function computeBackupSha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Encrypts backup data using AES-256-GCM + independent Encrypt-then-MAC HMAC-SHA256.
 * Never writes keys or passphrases alongside the output.
 *
 * Layout: MRJBKUP1 (8) || salt (32) || iv (12) || gcmTag (16) || hmacTag (32) || ciphertext (N)
 *
 * @param {Buffer} plaintext
 * @param {string} passphrase
 * @returns {{ encrypted: Buffer, sha256: string }}
 */
export function encryptBackupBuffer(plaintext, passphrase) {
  if (!Buffer.isBuffer(plaintext) || plaintext.length === 0) {
    throw new Error('Backup plaintext must be a non-empty Buffer');
  }
  if (plaintext.length > MAX_BACKUP_BYTES) {
    throw new Error('Backup plaintext exceeds maximum supported size limit');
  }

  const salt = crypto.randomBytes(SALT_BYTES);
  const iv = crypto.randomBytes(IV_BYTES);
  const { encKey, hmacKey } = deriveBackupSubkeys(passphrase, salt);

  try {
    const aad = Buffer.concat([BACKUP_ENVELOPE_MAGIC, salt, iv]);
    const cipher = crypto.createCipheriv('aes-256-gcm', encKey, iv);
    cipher.setAAD(aad);
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const gcmTag = cipher.getAuthTag();

    const macInput = Buffer.concat([aad, gcmTag, ciphertext]);
    const hmacTag = crypto.createHmac('sha256', hmacKey).update(macInput).digest();
    const encrypted = Buffer.concat([aad, gcmTag, hmacTag, ciphertext]);

    return {
      encrypted,
      sha256: computeBackupSha256(encrypted),
    };
  } finally {
    encKey.fill(0);
    hmacKey.fill(0);
  }
}

/**
 * Verifies optional SHA-256 manifest digest, validates the independent HMAC-SHA256 tag
 * before decryption, and decrypts the AES-256-GCM authenticated payload.
 *
 * @param {Buffer} encryptedBuffer
 * @param {string} passphrase
 * @param {string | null} [expectedSha256]
 * @returns {Buffer}
 */
export function decryptBackupBuffer(encryptedBuffer, passphrase, expectedSha256 = null) {
  if (!Buffer.isBuffer(encryptedBuffer) || encryptedBuffer.length <= MIN_ENVELOPE_BYTES) {
    throw new Error('Encrypted backup is missing or truncated');
  }
  if (encryptedBuffer.length > MAX_BACKUP_BYTES + MIN_ENVELOPE_BYTES) {
    throw new Error('Encrypted backup exceeds maximum supported size limit');
  }

  if (expectedSha256 !== null) {
    if (typeof expectedSha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(expectedSha256.trim())) {
      throw new Error('Invalid expected SHA-256 checksum format');
    }
    const actualDigest = Buffer.from(computeBackupSha256(encryptedBuffer), 'hex');
    const expectedDigest = Buffer.from(expectedSha256.trim(), 'hex');
    if (!crypto.timingSafeEqual(actualDigest, expectedDigest)) {
      throw new Error('Backup SHA-256 checksum mismatch');
    }
  }

  const prefix = encryptedBuffer.subarray(0, BACKUP_ENVELOPE_PREFIX.length);
  if (!crypto.timingSafeEqual(prefix, BACKUP_ENVELOPE_PREFIX)) {
    throw new Error('Unsupported or corrupted backup envelope header');
  }
  const magic = encryptedBuffer.subarray(0, BACKUP_ENVELOPE_MAGIC.length);
  if (!crypto.timingSafeEqual(magic, BACKUP_ENVELOPE_MAGIC)) {
    throw new Error('Unsupported backup envelope version');
  }

  const saltStart = BACKUP_ENVELOPE_MAGIC.length;
  const ivStart = saltStart + SALT_BYTES;
  const gcmTagStart = ivStart + IV_BYTES;
  const hmacTagStart = gcmTagStart + GCM_TAG_BYTES;
  const ciphertextStart = hmacTagStart + HMAC_BYTES;

  const salt = encryptedBuffer.subarray(saltStart, ivStart);
  const iv = encryptedBuffer.subarray(ivStart, gcmTagStart);
  const gcmTag = encryptedBuffer.subarray(gcmTagStart, hmacTagStart);
  const hmacTag = encryptedBuffer.subarray(hmacTagStart, ciphertextStart);
  const ciphertext = encryptedBuffer.subarray(ciphertextStart);

  const aad = encryptedBuffer.subarray(0, gcmTagStart);
  const { encKey, hmacKey } = deriveBackupSubkeys(passphrase, salt);

  try {
    const macInput = Buffer.concat([aad, gcmTag, ciphertext]);
    const expectedHmac = crypto.createHmac('sha256', hmacKey).update(macInput).digest();
    if (!crypto.timingSafeEqual(hmacTag, expectedHmac)) {
      throw new Error('Backup HMAC verification failed (tampered data or incorrect passphrase)');
    }

    const decipher = crypto.createDecipheriv('aes-256-gcm', encKey, iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(gcmTag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } finally {
    encKey.fill(0);
    hmacKey.fill(0);
  }
}
