import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const appSource = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');

test('Maharaj Ji and Hanuman Ji WebP assets exist in public/images', async () => {
  const maharaj = await stat(new URL('../public/images/maharaj-ji.webp', import.meta.url));
  const hanuman = await stat(new URL('../public/images/hanuman-ji.webp', import.meta.url));
  assert.ok(maharaj.size > 1024);
  assert.ok(hanuman.size > 1024);
});

test('Maharaj Ji and Hanuman Ji images use next/image with required devotional captions and alt text', () => {
  assert.match(appSource, /import Image from 'next\/image'/);
  assert.match(appSource, /src="\/images\/maharaj-ji\.webp"/);
  assert.match(appSource, /src="\/images\/hanuman-ji\.webp"/);
  assert.match(appSource, /श्री नीम करोली बाबा महाराज जी/);
  assert.match(appSource, /श्री हनुमते नमः/);
  assert.match(appSource, /width=\{453\}[\s\S]*height=\{640\}/);
  assert.match(appSource, /width=\{720\}[\s\S]*height=\{960\}/);
});
