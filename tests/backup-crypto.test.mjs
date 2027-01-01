import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  BACKUP_ENVELOPE_MAGIC,
  MAX_BACKUP_BYTES,
  computeBackupSha256,
  decryptBackupBuffer,
  deriveBackupSubkeys,
  encryptBackupBuffer,
} from '../lib/backup-crypto.js';
import { buildPersonalExport } from '../lib/phase-five.js';
import {
  MAX_PERSONAL_BACKUP_BYTES,
  PERSONAL_BACKUP_FORMAT,
  encryptPersonalBackup,
  executePersonalBackupRestore,
  importPersonalBackupContent,
} from '../lib/personal-backup.js';

const execFileAsync = promisify(execFile);

const PASSPHRASE = 'Test-Strong-Passphrase-!2026-Ram-Jyoti';
const SAMPLE_PAYLOAD = Buffer.from('PGDMP\x01\x0e\x00synthetic-pg-dump-payload-108', 'utf8');

test('derives independent encryption and HMAC subkeys and performs authenticated round-trip', () => {
  const salt = crypto.randomBytes(32);
  const { encKey, hmacKey } = deriveBackupSubkeys(PASSPHRASE, salt);
  assert.equal(encKey.length, 32);
  assert.equal(hmacKey.length, 32);
  assert.equal(encKey.equals(hmacKey), false);

  const { encrypted, sha256 } = encryptBackupBuffer(SAMPLE_PAYLOAD, PASSPHRASE);
  assert.equal(encrypted.subarray(0, 8).equals(BACKUP_ENVELOPE_MAGIC), true);
  assert.equal(sha256, computeBackupSha256(encrypted));

  const decrypted = decryptBackupBuffer(encrypted, PASSPHRASE, sha256);
  assert.equal(decrypted.equals(SAMPLE_PAYLOAD), true);
});

test('rejects tampered ciphertext, header, salt, IV, GCM tag, HMAC tag, and unsupported versions', () => {
  const { encrypted } = encryptBackupBuffer(SAMPLE_PAYLOAD, PASSPHRASE);

  const badCipher = Buffer.from(encrypted);
  badCipher[badCipher.length - 1] ^= 0x01;
  assert.throws(() => decryptBackupBuffer(badCipher, PASSPHRASE), /HMAC verification failed/);

  const badMagic = Buffer.from(encrypted);
  badMagic[0] ^= 0xff;
  assert.throws(() => decryptBackupBuffer(badMagic, PASSPHRASE), /envelope header/);

  const badVersion = Buffer.from(encrypted);
  badVersion[7] = '2'.charCodeAt(0);
  assert.throws(() => decryptBackupBuffer(badVersion, PASSPHRASE), /Unsupported backup envelope version/);

  const badSalt = Buffer.from(encrypted);
  badSalt[10] ^= 0x01;
  assert.throws(() => decryptBackupBuffer(badSalt, PASSPHRASE), /HMAC verification failed/);

  const badIv = Buffer.from(encrypted);
  badIv[42] ^= 0x01;
  assert.throws(() => decryptBackupBuffer(badIv, PASSPHRASE), /HMAC verification failed/);

  const badGcmTag = Buffer.from(encrypted);
  badGcmTag[55] ^= 0x01;
  assert.throws(() => decryptBackupBuffer(badGcmTag, PASSPHRASE), /HMAC verification failed/);

  const badHmac = Buffer.from(encrypted);
  badHmac[72] ^= 0x01;
  assert.throws(() => decryptBackupBuffer(badHmac, PASSPHRASE), /HMAC verification failed/);
});

test('rejects incorrect passphrase, truncated files, corrupted bytes, DoS size limits, and SHA-256 mismatches', () => {
  const { encrypted, sha256 } = encryptBackupBuffer(SAMPLE_PAYLOAD, PASSPHRASE);

  assert.throws(
    () => decryptBackupBuffer(encrypted, 'Wrong-Passphrase-!2026-Ram-Jyoti'),
    /HMAC verification failed/,
  );
  assert.throws(() => encryptBackupBuffer(SAMPLE_PAYLOAD, 'short'), /at least 12 characters/);
  assert.throws(() => encryptBackupBuffer(SAMPLE_PAYLOAD, 'x'.repeat(1025)), /maximum allowed length/);
  assert.throws(() => decryptBackupBuffer(Buffer.alloc(MAX_BACKUP_BYTES + 200), PASSPHRASE), /size limit/);

  assert.throws(() => decryptBackupBuffer(encrypted.subarray(0, 16), PASSPHRASE), /truncated/);
  assert.throws(() => decryptBackupBuffer(encrypted.subarray(0, 100), PASSPHRASE), /truncated/);
  assert.throws(
    () => decryptBackupBuffer(encrypted.subarray(0, encrypted.length - 1), PASSPHRASE),
    /HMAC verification failed/,
  );
  assert.throws(() => decryptBackupBuffer(crypto.randomBytes(256), PASSPHRASE), /envelope header/);

  const wrongDigest = '0'.repeat(64);
  assert.throws(() => decryptBackupBuffer(encrypted, PASSPHRASE, wrongDigest), /SHA-256 checksum mismatch/);
  assert.equal(decryptBackupBuffer(encrypted, PASSPHRASE, sha256).equals(SAMPLE_PAYLOAD), true);
});

test('scripts/backup-archive.mjs encrypts, verifies sidecar SHA-256, and restores synthetic dump', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'mrj-cli-backup-'));
  try {
    const inFile = path.join(tmpDir, 'synth.dump');
    const encFile = path.join(tmpDir, 'synth.dump.mrjbak');
    const outFile = path.join(tmpDir, 'synth.restored.dump');
    await fs.writeFile(inFile, SAMPLE_PAYLOAD);

    const env = { ...process.env, MRJ_BACKUP_PASSPHRASE: PASSPHRASE };
    await execFileAsync('node', ['scripts/backup-archive.mjs', 'encrypt', inFile, encFile], { env });
    await execFileAsync('node', ['scripts/backup-archive.mjs', 'decrypt', encFile, outFile], { env });

    const restored = await fs.readFile(outFile);
    assert.equal(restored.equals(SAMPLE_PAYLOAD), true);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('personal backup workflow integrates export -> encrypt -> decrypt -> restore and legacy v1 compatibility', async () => {
  const syntheticExport = buildPersonalExport({
    exportedAt: '2026-12-18T12:00:00.000Z',
    jaap: {
      totalJaap: 108,
      totalMala: 1,
      totalJyoti: 1,
      currentMalaCount: 0,
      dailyCounts: { '2026-12-18': 108 },
      lastUpdated: '2026-12-18T12:00:00.000Z',
    },
    sankalp: {
      cloud: null,
      local: {
        startDate: '2026-12-01',
        dailyTarget: 108,
        createdAt: '2026-12-01T06:00:00.000Z',
        baselineDailyCount: 0,
      },
    },
    wallSubmissions: {
      cloud: [],
      local: [
        { id: 'entry-1', text: 'श्री राम', createdAt: '2026-12-18T10:00:00.000Z' },
      ],
    },
  });

  const legacyRestored = await importPersonalBackupContent(JSON.stringify(syntheticExport));
  assert.equal(legacyRestored.jaap.totalJaap, 108);
  assert.equal(legacyRestored.localSankalp?.dailyTarget, 108);
  assert.equal(legacyRestored.localWall[0].text, 'श्री राम');

  const encryptedJson = await encryptPersonalBackup(syntheticExport, PASSPHRASE);
  const envelope = JSON.parse(encryptedJson);
  assert.equal(envelope.format, PERSONAL_BACKUP_FORMAT);
  assert.equal(envelope.version, 1);
  assert.equal(encryptedJson.includes('totalJaap'), false);
  assert.equal(encryptedJson.includes('श्री राम'), false);

  const restored = await importPersonalBackupContent(encryptedJson, PASSPHRASE);
  assert.deepEqual(restored.jaap, syntheticExport.jaap);
  assert.deepEqual(restored.localSankalp, syntheticExport.sankalp.local);
  assert.equal(restored.localWall.length, 1);
  assert.equal(restored.localWall[0].text, 'श्री राम');

  await assert.rejects(
    () => importPersonalBackupContent(encryptedJson, 'Wrong-Passphrase-!2026-Ram-Jyoti'),
    /integrity check failed/,
  );

  const tamperedCipher = { ...envelope, ciphertext: Buffer.from('tampered-bytes-123456789').toString('base64') };
  await assert.rejects(
    () => importPersonalBackupContent(JSON.stringify(tamperedCipher), PASSPHRASE),
    /SHA-256 checksum verification failed/,
  );

  const alteredMeta = { ...envelope, version: 2 };
  await assert.rejects(
    () => importPersonalBackupContent(JSON.stringify(alteredMeta), PASSPHRASE),
    /Unsupported encrypted backup version/,
  );

  const alteredSalt = { ...envelope, salt: Buffer.from(crypto.randomBytes(32)).toString('base64') };
  await assert.rejects(
    () => importPersonalBackupContent(JSON.stringify(alteredSalt), PASSPHRASE),
    /SHA-256 checksum verification failed/,
  );

  await assert.rejects(() => importPersonalBackupContent(encryptedJson.slice(0, 80), PASSPHRASE), /not valid JSON/);

  const unsupportedLegacy = { ...syntheticExport, exportVersion: 99 };
  await assert.rejects(() => importPersonalBackupContent(JSON.stringify(unsupportedLegacy)), /Unsupported personal backup/);

  await assert.rejects(
    () => importPersonalBackupContent('a'.repeat(MAX_PERSONAL_BACKUP_BYTES * 2 + 100), PASSPHRASE),
    /size limit/,
  );

  const phaseFiveUi = await fs.readFile(new URL('../components/phase-five-tools.tsx', import.meta.url), 'utf8');
  const appUi = await fs.readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
  assert.match(phaseFiveUi, /encryptPersonalBackup/);
  assert.match(phaseFiveUi, /executePersonalBackupRestore/);
  assert.match(phaseFiveUi, /restoreOverwriteConfirm/);
  assert.match(phaseFiveUi, /finally\s*\{\s*setBackupPassphrase\(''\);\s*setBusy\(false\);/);
  assert.match(phaseFiveUi, /mrj-personal-data-restored/);
  assert.match(appUi, /mrj-personal-data-restored/);
});

test('F-03 backup parser enforces unambiguous format routing and preserves state on all invalid restores', async () => {
  const baselineJaap = {
    totalJaap: 108,
    totalMala: 1,
    totalJyoti: 1,
    currentMalaCount: 0,
    dailyCounts: { '2026-12-18': 108 },
    lastUpdated: '2026-12-18T12:00:00.000Z',
  };
  const baselineSankalp = {
    startDate: '2026-12-10',
    dailyTarget: 54,
    createdAt: '2026-12-10T06:00:00.000Z',
    baselineDailyCount: 0,
  };
  const baselineWall = [{ id: 'keep-1', text: 'श्री राम', createdAt: '2026-12-18T08:00:00.000Z' }];

  const map = new Map([
    ['maharaj-ji-ram-jyoti-jaap-v1', JSON.stringify(baselineJaap)],
    ['mrj-40-day-sankalp-v1', JSON.stringify(baselineSankalp)],
    ['mrj-ram-naam-wall-v1', JSON.stringify(baselineWall)],
  ]);
  const storage = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
  };

  function snapshotStorage() {
    return {
      jaap: JSON.parse(map.get('maharaj-ji-ram-jyoti-jaap-v1')),
      sankalp: JSON.parse(map.get('mrj-40-day-sankalp-v1')),
      wall: JSON.parse(map.get('mrj-ram-naam-wall-v1')),
    };
  }

  const incomingExport = buildPersonalExport({
    exportedAt: '2026-12-19T00:00:00.000Z',
    jaap: {
      totalJaap: 216,
      totalMala: 2,
      totalJyoti: 2,
      currentMalaCount: 0,
      dailyCounts: { '2026-12-19': 216 },
      lastUpdated: '2026-12-19T00:00:00.000Z',
    },
    sankalp: {
      cloud: null,
      local: {
        startDate: '2026-12-01',
        dailyTarget: 216,
        createdAt: '2026-12-01T00:00:00.000Z',
        baselineDailyCount: 0,
      },
    },
    wallSubmissions: {
      cloud: [],
      local: [{ id: 'new-1', text: 'राम राम', createdAt: '2026-12-19T00:00:00.000Z' }],
    },
  });
  const encryptedJson = await encryptPersonalBackup(incomingExport, PASSPHRASE);
  const envelope = JSON.parse(encryptedJson);

  const encryptedNoJaapPayload = await encryptPersonalBackup(
    { product: 'Maharaj Ji Ram Jyoti', exportVersion: 1, sankalp: { local: null }, wallSubmissions: { local: [] } },
    PASSPHRASE,
  );

  const wrongPass = 'Wrong-Passphrase-!2026-Ram-Jyoti';
  const modifiedHmac = Buffer.from(envelope.hmac, 'base64');
  modifiedHmac[0] ^= 0xff;
  const modifiedSha = `${envelope.sha256.slice(0, -1)}${envelope.sha256.endsWith('0') ? '1' : '0'}`;
  const missingFormatEnvelope = { ...envelope };
  delete missingFormatEnvelope.format;

  const rejectedCases = [
    { name: 'encrypted envelope with injected exportVersion: 1', raw: JSON.stringify({ ...envelope, exportVersion: 1 }), pass: '' },
    { name: 'encrypted envelope with injected exportVersion: 1 even with passphrase', raw: JSON.stringify({ ...envelope, exportVersion: 1 }), pass: PASSPHRASE },
    { name: 'encrypted envelope with altered exportVersion does not enter legacy parsing', raw: JSON.stringify({ ...envelope, exportVersion: 99 }), pass: '' },
    { name: 'wrong passphrase', raw: encryptedJson, pass: wrongPass },
    { name: 'modified ciphertext', raw: JSON.stringify({ ...envelope, ciphertext: Buffer.from('tampered-ciphertext-bytes').toString('base64') }), pass: PASSPHRASE },
    { name: 'modified HMAC', raw: JSON.stringify({ ...envelope, hmac: modifiedHmac.toString('base64') }), pass: PASSPHRASE },
    { name: 'modified checksum', raw: JSON.stringify({ ...envelope, sha256: modifiedSha }), pass: PASSPHRASE },
    { name: 'missing encrypted format field', raw: JSON.stringify(missingFormatEnvelope), pass: PASSPHRASE },
    { name: 'unknown encrypted version', raw: JSON.stringify({ ...envelope, version: 2 }), pass: PASSPHRASE },
    { name: 'unknown legacy exportVersion', raw: JSON.stringify({ ...incomingExport, exportVersion: 2 }), pass: '' },
    { name: 'ambiguous legacy payload containing format marker', raw: JSON.stringify({ ...incomingExport, format: PERSONAL_BACKUP_FORMAT }), pass: '' },
    { name: 'ambiguous legacy payload containing crypto markers', raw: JSON.stringify({ ...incomingExport, ciphertext: 'AAAA', kdf: 'none' }), pass: '' },
    { name: 'malformed JSON', raw: '{not valid json', pass: PASSPHRASE },
    { name: 'legacy export missing required jaap payload', raw: JSON.stringify({ product: 'Maharaj Ji Ram Jyoti', exportVersion: 1 }), pass: '' },
    { name: 'legacy export with array jaap payload', raw: JSON.stringify({ product: 'Maharaj Ji Ram Jyoti', exportVersion: 1, jaap: [] }), pass: '' },
    { name: 'encrypted backup whose decrypted payload lacks jaap', raw: encryptedNoJaapPayload, pass: PASSPHRASE },
    { name: 'unsupported extra metadata on encrypted envelope', raw: JSON.stringify({ ...envelope, alg: 'none', bypass: true }), pass: PASSPHRASE },
    { name: 'unsupported KDF metadata on encrypted envelope', raw: JSON.stringify({ ...envelope, kdf: 'plain-none' }), pass: PASSPHRASE },
  ];

  const initialSnapshot = snapshotStorage();
  for (const item of rejectedCases) {
    let confirmCalls = 0;
    let caughtError = null;
    try {
      await executePersonalBackupRestore({
        rawText: item.raw,
        passphrase: item.pass,
        storage,
        confirmOverwrite: () => {
          confirmCalls += 1;
          return true;
        },
        currentJaapTotal: baselineJaap.totalJaap,
      });
    } catch (error) {
      caughtError = error;
    }
    assert.ok(caughtError instanceof Error, `Expected rejection for ${item.name}`);
    assert.equal(caughtError.message.includes(PASSPHRASE), false, `Passphrase leaked in error for ${item.name}`);
    assert.equal(caughtError.message.includes(wrongPass), false, `Passphrase leaked in error for ${item.name}`);
    assert.equal(confirmCalls, 0, `Overwrite confirm must not run for invalid case: ${item.name}`);
    assert.deepEqual(snapshotStorage(), initialSnapshot, `Existing data changed for invalid case: ${item.name}`);
  }

  // Verify Cancel on valid encrypted backup preserves existing data
  let cancelConfirmCalls = 0;
  const cancelled = await executePersonalBackupRestore({
    rawText: encryptedJson,
    passphrase: PASSPHRASE,
    storage,
    confirmOverwrite: () => {
      cancelConfirmCalls += 1;
      return false;
    },
    currentJaapTotal: baselineJaap.totalJaap,
  });
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(cancelConfirmCalls, 1);
  assert.deepEqual(snapshotStorage(), initialSnapshot);

  // Verify Accept on valid encrypted backup restores exact data and repeated import stays idempotent
  let acceptConfirmCalls = 0;
  const accepted = await executePersonalBackupRestore({
    rawText: encryptedJson,
    passphrase: PASSPHRASE,
    storage,
    confirmOverwrite: () => {
      acceptConfirmCalls += 1;
      return true;
    },
    currentJaapTotal: baselineJaap.totalJaap,
  });
  assert.equal(accepted.status, 'restored');
  assert.equal(acceptConfirmCalls, 1);
  assert.equal(snapshotStorage().jaap.totalJaap, 216);
  assert.equal(snapshotStorage().jaap.totalMala, 2);
  assert.equal(snapshotStorage().jaap.totalJyoti, 2);
  assert.equal(snapshotStorage().sankalp.dailyTarget, 216);
  assert.equal(snapshotStorage().wall[0].text, 'राम राम');

  const repeated = await executePersonalBackupRestore({
    rawText: JSON.stringify(incomingExport),
    passphrase: '',
    storage,
    confirmOverwrite: () => true,
    currentJaapTotal: 216,
  });
  assert.equal(repeated.status, 'restored');
  assert.equal(snapshotStorage().jaap.totalJaap, 216);
  assert.equal(snapshotStorage().jaap.totalMala, 2);
  assert.equal(snapshotStorage().jaap.totalJyoti, 2);
});
