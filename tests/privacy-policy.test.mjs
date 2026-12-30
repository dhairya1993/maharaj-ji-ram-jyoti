import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const privacyPage = await readFile(new URL('../app/privacy/page.tsx', import.meta.url), 'utf8');
const ramJyotiApp = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const phaseFiveTools = await readFile(new URL('../components/phase-five-tools.tsx', import.meta.url), 'utf8');
const globalsCss = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

test('/privacy route defines Production-main-compatible SEO metadata and avoids Preview-only helpers', () => {
  assert.match(privacyPage, /import \{ getPublicSiteUrl \} from '@\/lib\/site-url\.js';/);
  assert.match(privacyPage, /title:\s*pageTitle/);
  assert.match(privacyPage, /Privacy Policy \| Maharaj Ji Ram Jyoti/);
  assert.match(privacyPage, /alternates:\s*\{\s*canonical:\s*'\/privacy'\s*\}/);
  assert.match(privacyPage, /robots:\s*\{[\s\S]*index:\s*true[\s\S]*follow:\s*true/);
  assert.match(privacyPage, /url:\s*`\$\{publicSiteUrl\}\/privacy`/);

  assert.doesNotMatch(privacyPage, /@\/components\/brand-logo/);
  assert.doesNotMatch(privacyPage, /@\/lib\/seo\.js/);
  assert.doesNotMatch(privacyPage, /resolveConfiguredSiteUrl/);
  assert.doesNotMatch(privacyPage, /isPreviewDeployment/);
  assert.doesNotMatch(privacyPage, /BrandLogo/);
  assert.doesNotMatch(privacyPage, /\/images\/maharaj-ji\.webp/);
});

test('/privacy route renders all 12 policy sections and accessibility landmarks', () => {
  const headings = [
    '1. Introduction',
    '2. Information We Collect',
    '3. Guest Mode &amp; Local Browser Storage',
    '4. How We Use Information',
    '5. Cloud Storage &amp; Security',
    '6. Optional Sign-In &amp; Google OAuth',
    '7. Data Sharing &amp; Third Parties',
    '8. Data Retention',
    '9. JSON Export &amp; Data Deletion Limitations',
    "10. Children&apos;s Privacy",
    '11. Policy Updates',
    '12. Contact',
  ];

  for (const heading of headings) {
    assert.ok(privacyPage.includes(heading), `Missing heading: ${heading}`);
  }

  assert.match(privacyPage, /className="skip-link"/);
  assert.match(privacyPage, /<main id="main-content"/);
  assert.match(privacyPage, /aria-label="Privacy Policy sections"/);
  assert.match(privacyPage, /aria-label="Privacy page navigation"/);
});

test('/privacy page accurately discloses Guest storage, Jaap/Mala/Diya, Sankalp, Wall, export, and deletion limits', () => {
  assert.match(privacyPage, /Guest mode[\s\S]*browser local storage/i);
  assert.match(privacyPage, /108-bead Mala/);
  assert.match(privacyPage, /Digital Diya/);
  assert.match(privacyPage, /40-day Sankalp/);
  assert.match(privacyPage, /Ram Naam Wall/);
  assert.match(privacyPage, /Daily Bhakti Calendar/);
  assert.match(privacyPage, /offline/i);
  assert.match(privacyPage, /Download my data/);
  assert.match(privacyPage, /maharaj-ji-ram-jyoti-my-data\.json/);
  assert.match(privacyPage, /delete_my_personal_seva_data\(\)/);
  assert.match(privacyPage, /retains your underlying Supabase Authentication login account/i);
  assert.match(privacyPage, /Full self-service deletion of the underlying authentication account is not currently implemented/i);
  assert.match(privacyPage, /does <strong>not<\/strong> request access to Gmail, Google Drive/i);

  assert.doesNotMatch(
    privacyPage,
    /MRJ-PERSONAL-BACKUP-V1|AES-256-GCM|BroadcastChannel|CSP Report-Only|Content-Security-Policy-Report-Only|3D Mala|email signup is currently disabled|GDPR compliant|CCPA compliant|100% secure|@gmail\.com/i,
  );
});

test('home footer includes localized trilingual links to /privacy and #privacy-controls', () => {
  assert.match(ramJyotiApp, /import Link from 'next\/link';/);
  assert.match(ramJyotiApp, /privacyPolicy:\s*'Privacy Policy'/);
  assert.match(ramJyotiApp, /privacyPolicy:\s*'गोपनीयता नीति'/);
  assert.match(ramJyotiApp, /privacyPolicy:\s*'ગોપનીયતા નીતિ'/);
  assert.match(ramJyotiApp, /privacyControls:\s*'Data & Privacy Controls'/);
  assert.match(ramJyotiApp, /privacyControls:\s*'डेटा व गोपनीयता नियंत्रण'/);
  assert.match(ramJyotiApp, /privacyControls:\s*'ડેટા અને ગોપનીયતા નિયંત્રણો'/);
  assert.match(ramJyotiApp, /<Link href="\/privacy">\{t\.privacyPolicy\}<\/Link>/);
  assert.match(ramJyotiApp, /<a href="#privacy-controls">\{t\.privacyControls\}<\/a>/);
  assert.match(phaseFiveTools, /id="privacy-controls"/);
});

test('Privacy Policy CSS defines required responsive classes without Preview-only tokens', () => {
  assert.match(globalsCss, /\.footer-links\{/);
  assert.match(globalsCss, /\.privacy-shell\{/);
  assert.match(globalsCss, /\.privacy-hero\{/);
  assert.match(globalsCss, /\.privacy-page-main\{/);
  assert.match(globalsCss, /\.privacy-toc\{/);
  assert.match(globalsCss, /\.privacy-card\{/);
  assert.match(globalsCss, /@media\(max-width:650px\)\{[\s\S]*\.privacy-page-main/);
  assert.doesNotMatch(globalsCss, /--gold-deep/);
  assert.doesNotMatch(globalsCss, /brand-emblem/);
});
