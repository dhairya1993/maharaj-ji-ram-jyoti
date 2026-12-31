import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const privacyPage = await readFile(new URL('../app/privacy/page.tsx', import.meta.url), 'utf8');
const ramJyotiApp = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const globalsCss = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

test('/privacy page defines complete SEO metadata aligned with Preview and Production rules', () => {
  assert.match(privacyPage, /title:\s*pageTitle/);
  assert.match(privacyPage, /Privacy Policy \| Maharaj Ji Ram Jyoti/);
  assert.match(privacyPage, /alternates:\s*\{\s*canonical:\s*'\/privacy'\s*\}/);
  assert.match(privacyPage, /previewDeployment\s*\?\s*\{\s*index:\s*false,\s*follow:\s*false,\s*nocache:\s*true\s*\}/);
  assert.match(privacyPage, /url:\s*`\$\{publicSiteUrl\}\/privacy`/);
});

test('/privacy page renders all 12 verified Privacy Policy sections and accessibility landmarks', () => {
  const headings = [
    '1. Introduction',
    '2. Information We Collect',
    '3. Guest Mode and Browser Local Storage',
    '4. How We Use Information',
    '5. Data Storage and Security',
    '6. Google Sign-In',
    '7. Data Sharing',
    '8. Data Retention',
    '9. Account and Data Deletion',
    "10. Children's Privacy",
    '11. Policy Updates',
    '12. Contact',
  ];
  for (const heading of headings) {
    assert.ok(privacyPage.includes(heading), `Missing heading: ${heading}`);
  }
  assert.match(privacyPage, /className="skip-link"/);
  assert.match(privacyPage, /<main id="main-content"/);
  assert.match(privacyPage, /aria-label="Privacy Policy sections"/);
});

test('/privacy page states only verified privacy, storage, OAuth, and deletion practices', () => {
  assert.match(privacyPage, /maharaj-ji-ram-jyoti-jaap-v1/);
  assert.match(privacyPage, /delete_my_personal_seva_data\(\)/);
  assert.match(privacyPage, /auth_account_retained:\s*true/);
  assert.match(privacyPage, /Full self-service deletion of the underlying authentication account is not currently implemented/i);
  assert.match(privacyPage, /openid/);
  assert.match(privacyPage, /userinfo\.email/);
  assert.match(privacyPage, /userinfo\.profile/);
  assert.match(privacyPage, /does <strong>not<\/strong> request or receive access to Gmail, Google Drive/i);
  assert.doesNotMatch(privacyPage, /GDPR compliant|CCPA compliant|support@|@gmail\.com|100% secure/i);
});

test('home footer includes accessible trilingual links to /privacy and #privacy-controls', () => {
  assert.match(ramJyotiApp, /import Link from 'next\/link';/);
  assert.match(ramJyotiApp, /privacyPolicy:\s*'Privacy Policy'/);
  assert.match(ramJyotiApp, /privacyPolicy:\s*'गोपनीयता नीति'/);
  assert.match(ramJyotiApp, /privacyPolicy:\s*'ગોપનીયતા નીતિ'/);
  assert.match(ramJyotiApp, /<Link href="\/privacy">\{t\.privacyPolicy\}<\/Link>/);
  assert.match(ramJyotiApp, /<a href="#privacy-controls">/);
  assert.match(privacyPage, /Download my data/);
});

test('responsive Privacy Policy CSS uses canonical ivory/forest/gold design system tokens', () => {
  assert.match(globalsCss, /\.footer-links\{/);
  assert.match(globalsCss, /\.privacy-page-main\{/);
  assert.match(globalsCss, /\.privacy-hero\{/);
  assert.match(globalsCss, /\.privacy-toc\{/);
  assert.match(globalsCss, /\.privacy-card\{/);
  assert.match(globalsCss, /@media\(max-width:650px\)\{[\s\S]*\.privacy-page-main/);
});
