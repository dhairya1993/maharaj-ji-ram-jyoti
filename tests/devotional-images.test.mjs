import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const appSource = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const darshanSource = await readFile(new URL('../components/maharaj-darshan.tsx', import.meta.url), 'utf8');
const hanumanSource = await readFile(new URL('../components/hanuman-bhakti.tsx', import.meta.url), 'utf8');
const logoSource = await readFile(new URL('../components/brand-logo.tsx', import.meta.url), 'utf8');
const layoutSource = await readFile(new URL('../app/layout.tsx', import.meta.url), 'utf8');
const manifestSource = await readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8');

const requiredImages = [
  'public/images/maharaj-ji.webp',
  'public/images/maharaj-ji-emblem.webp',
  'public/images/maharaj-ji-blessing.webp',
  'public/images/maharaj-ji-murti-kainchi.webp',
  'public/images/maharaj-ji-ramdass-library.webp',
  'public/images/kainchi-dham-morning.webp',
  'public/images/vrindavan-samadhi-mandir.webp',
  'public/images/hanuman-ji.webp',
  'public/images/hanuman-ji-pranam.webp',
  'public/images/hanuman-ji-gada.webp',
  'public/images/hanuman-ji-bhakti.webp',
  'public/favicon.png',
  'public/apple-icon.png',
  'public/icon-192.png',
  'public/icon-512.png',
  'docs/IMAGE_LICENSES.md',
];

test('all Maharaj Ji, Hanuman Ji, favicon, and PWA icon assets exist', async () => {
  for (const relPath of requiredImages) {
    const info = await stat(new URL(`../${relPath}`, import.meta.url));
    assert.ok(info.size > 500, `${relPath} should be non-empty`);
  }
});

test('brand logo, favicon, and PWA manifest use Maharaj Ji emblem and tagline', () => {
  assert.match(logoSource, /maharaj-ji-emblem\.webp/);
  assert.match(logoSource, /Dedicated to Neem Karoli Baba Maharaj Ji/);
  assert.match(layoutSource, /favicon\.png/);
  assert.match(layoutSource, /apple-icon\.png/);
  assert.match(manifestSource, /icon-192\.png/);
  assert.match(manifestSource, /icon-512\.png/);
});

test('homepage hero uses priority Maharaj Ji portrait and required Sankalp Abhiyan copy', () => {
  assert.match(appSource, /src="\/images\/maharaj-ji\.webp"/);
  assert.match(appSource, /priority/);
  assert.match(appSource, /श्री नीम करोली बाबा महाराज जी को समर्पित/);
  assert.match(appSource, /एक विश्व, एक संकल्प, एक नाम — श्री राम/);
  assert.match(appSource, /राम नाम जाप शुरू करें/);
  assert.match(appSource, /वैश्विक राम नाम संकल्प से जुड़ें/);
  assert.match(appSource, /A Global Ram Naam Sankalp, Dedicated to Neem Karoli Baba Maharaj Ji\./);
});

test('Maharaj Ji Darshan and Hanuman Ji Bhakti sections render distinct verified assets', () => {
  assert.match(darshanSource, /हमारे प्रेरणास्रोत – नीम करोली बाबा महाराज जी/);
  assert.match(darshanSource, /बाबाजी की प्रेरणा, श्री राम का नाम/);
  assert.match(darshanSource, /maharaj-ji-blessing\.webp/);
  assert.match(darshanSource, /maharaj-ji-murti-kainchi\.webp/);
  assert.match(darshanSource, /kainchi-dham-morning\.webp/);
  assert.match(darshanSource, /vrindavan-samadhi-mandir\.webp/);
  assert.match(hanumanSource, /श्री हनुमते नमः/);
  assert.match(hanumanSource, /श्री राम भक्त हनुमान जी की भक्ति और सेवा को नमन/);
  assert.match(hanumanSource, /hanuman-ji\.webp/);
  assert.match(hanumanSource, /hanuman-ji-pranam\.webp/);
  assert.match(hanumanSource, /hanuman-ji-gada\.webp/);
  assert.match(hanumanSource, /hanuman-ji-bhakti\.webp/);
});
