import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Phase 17A.56 fixes Mantra Audio playback race, error fallback, and restart availability', async () => {
  const src = await readFile(new URL('../components/phase-nine-audio.tsx', import.meta.url), 'utf8');
  assert.match(src, /runIdRef/);
  assert.match(src, /runId !== runIdRef\.current/);
  assert.match(src, /setPlaybackError\(true\)/);
  assert.match(src, /disabled=\{!supported\}/);
  assert.doesNotMatch(src, /completed >= repeatTarget && status === 'stopped'/);
});

test('Phase 17A.56 adds Escape dismissal for Darshan lightbox and Mala completion modal', async () => {
  const darshanSrc = await readFile(new URL('../components/maharaj-darshan.tsx', import.meta.url), 'utf8');
  const appSrc = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');

  assert.match(darshanSrc, /event\.key === 'Escape'/);
  assert.match(darshanSrc, /lightboxCloseRef/);
  assert.match(appSrc, /if \(!showComplete\) return;/);
  assert.match(appSrc, /setShowComplete\(false\)/);
});

test('Phase 17A.56 updates outdated privacy copy, localizes Diya/history/closing copy, and centers heading badge crop', async () => {
  const appSrc = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
  const cssSrc = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

  assert.doesNotMatch(appSrc, /stored locally in this first version\. It is not uploaded to a server/);
  assert.doesNotMatch(appSrc, /108 naam smaran ke baad ek digital jyoti/);
  assert.match(appSrc, /jyotiDesc/);
  assert.match(appSrc, /illuminatedLabel/);
  assert.match(appSrc, /last7Days/);
  assert.match(appSrc, /totalNaamLabel/);
  assert.match(appSrc, /closingTitle/);
  assert.match(cssSrc, /\.heading-art-img\{[^}]*object-position:center 38%/);
});
