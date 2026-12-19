import fs from 'node:fs/promises';
import path from 'node:path';
import { decryptBackupBuffer, encryptBackupBuffer } from '../lib/backup-crypto.js';

function usage() {
  console.error('Usage: node scripts/backup-archive.mjs <encrypt|decrypt> <inputPath> <outputPath>');
  console.error('Passphrase must be supplied via ephemeral environment variable MRJ_BACKUP_PASSPHRASE.');
  process.exit(1);
}

const [command, inputPath, outputPath] = process.argv.slice(2);
if (!command || !inputPath || !outputPath || !['encrypt', 'decrypt'].includes(command)) {
  usage();
}

const passphrase = process.env.MRJ_BACKUP_PASSPHRASE;
if (!passphrase) {
  console.error('Missing MRJ_BACKUP_PASSPHRASE environment variable.');
  process.exit(1);
}

const resolvedIn = path.resolve(inputPath);
const resolvedOut = path.resolve(outputPath);

if (command === 'encrypt') {
  const plaintext = await fs.readFile(resolvedIn);
  const { encrypted, sha256 } = encryptBackupBuffer(plaintext, passphrase);
  await fs.writeFile(resolvedOut, encrypted);
  await fs.writeFile(`${resolvedOut}.sha256`, `${sha256}  ${path.basename(resolvedOut)}\n`, 'utf8');
  console.log(`Encrypted backup written cleanly (${encrypted.length} bytes, SHA-256 ${sha256}).`);
} else {
  const encrypted = await fs.readFile(resolvedIn);
  let expectedSha256 = process.env.MRJ_BACKUP_SHA256?.trim() || null;
  if (!expectedSha256) {
    try {
      const sidecar = await fs.readFile(`${resolvedIn}.sha256`, 'utf8');
      expectedSha256 = sidecar.trim().split(/\s+/)[0] || null;
    } catch {
      expectedSha256 = null;
    }
  }
  const plaintext = decryptBackupBuffer(encrypted, passphrase, expectedSha256);
  await fs.writeFile(resolvedOut, plaintext);
  console.log(`Verified and decrypted backup written (${plaintext.length} bytes).`);
}
