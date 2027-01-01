import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '@/components/brand-logo';
import { isPreviewDeployment } from '@/lib/seo.js';
import { resolveConfiguredSiteUrl } from '@/lib/site-url.js';

const previewDeployment = isPreviewDeployment();
const publicSiteUrl = previewDeployment ? null : resolveConfiguredSiteUrl();

const pageTitle = 'Privacy Policy | Maharaj Ji Ram Jyoti';
const pageDescription =
  'Privacy Policy for Maharaj Ji Ram Jyoti — transparent information on Guest localStorage, optional Google Sign-In, Supabase cloud Jaap storage, data exports, and deletion limits.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...(publicSiteUrl ? { alternates: { canonical: '/privacy' } } : {}),
  robots: previewDeployment
    ? { index: false, follow: false, nocache: true }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        },
      },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    type: 'website',
    locale: 'en_US',
    siteName: 'Maharaj Ji Ram Jyoti',
    ...(publicSiteUrl
      ? {
          url: `${publicSiteUrl}/privacy`,
          images: [
            {
              url: `${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`,
              width: 1200,
              height: 630,
              alt: 'Maharaj Ji Ram Jyoti — Digital Ram Naam Jaap, Rudraksha Mala, and Digital Jyoti',
            },
          ],
        }
      : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: pageDescription,
    ...(publicSiteUrl ? { images: [`${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`] } : {}),
  },
};

const POLICY_SECTIONS = [
  { id: 'introduction', label: '1. Introduction' },
  { id: 'information-collected', label: '2. Information We Collect' },
  { id: 'guest-local-storage', label: '3. Guest Mode & Local Storage' },
  { id: 'how-we-use', label: '4. How We Use Information' },
  { id: 'storage-security', label: '5. Data Storage & Security' },
  { id: 'google-sign-in', label: '6. Google Sign-In' },
  { id: 'data-sharing', label: '7. Data Sharing' },
  { id: 'data-retention', label: '8. Data Retention' },
  { id: 'account-deletion', label: '9. Account & Data Deletion' },
  { id: 'childrens-privacy', label: "10. Children's Privacy" },
  { id: 'policy-updates', label: '11. Policy Updates' },
  { id: 'contact', label: '12. Contact' },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="site-shell privacy-shell">
      <a className="skip-link" href="#main-content">
        Skip to Privacy Policy
      </a>

      <header className="site-header">
        <Link className="brand" href="/">
          <BrandLogo variant="header" showTagline={false} />
        </Link>
        <nav className="privacy-header-nav" aria-label="Privacy page navigation">
          <Link className="button button-secondary privacy-home-link" href="/">
            <span aria-hidden="true">←</span>
            <span>Return to Ram Naam Jaap</span>
          </Link>
        </nav>
      </header>

      <section className="privacy-hero">
        <div className="privacy-hero-inner">
          <span className="section-kicker">TRANSPARENT SEVA · RESPECTFUL STEWARDSHIP</span>
          <h1>Privacy Policy</h1>
          <p className="privacy-hero-lead">
            Maharaj Ji Ram Jyoti is a free, independent, non-commercial devotional platform dedicated to Shri Ram Naam remembrance and inspired by Neem Karoli Baba Maharaj Ji. This page explains clearly what stays on your device, what is stored when you optionally sign in with Google, and what controls you have.
          </p>
          <p className="privacy-hero-trilingual" lang="hi">
            यह स्वतंत्र एवं निःशुल्क भक्ति सेवा बिना खाता बनाए भी चलती है; वैकल्पिक Google साइन-इन चुनने पर केवल आपकी जाप-प्रगति और आवश्यक खाता जानकारी सुरक्षित रखी जाती है।
          </p>
          <p className="privacy-hero-trilingual" lang="gu">
            આ સ્વતંત્ર અને નિઃશુલ્ક ભક્તિ સેવા ખાતું બનાવ્યા વિના પણ ચાલે છે; વૈકલ્પિક Google સાઇન-ઇન પસંદ કરવા પર માત્ર તમારી જાપ પ્રગતિ અને જરૂરી ખાતા વિગતો સુરક્ષિત રાખવામાં આવે છે.
          </p>
          <div className="privacy-meta-strip">
            <span>Effective Date: December 28, 2026</span>
            <span>Last Updated: December 28, 2026</span>
            <span>Hosting: Vercel &amp; Supabase (Mumbai · ap-south-1)</span>
          </div>
        </div>
      </section>

      <main id="main-content" className="privacy-page-main">
        <nav className="privacy-toc" aria-label="Privacy Policy sections">
          <strong>Contents</strong>
          <ul>
            {POLICY_SECTIONS.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="privacy-article">
          <section id="introduction" className="privacy-card">
            <h2>1. Introduction</h2>
            <p>
              <strong>Maharaj Ji Ram Jyoti</strong> is an independent, non-commercial devotional web application offered without advertisements, paid tiers, donations checkout, or third-party ad tracking. It is not an official website of any ashram, temple trust, or commercial organization.
            </p>
            <p>
              You can use the 108-bead Ram Naam Jaap counter, Mala/Digital Jyoti tracker, Bhakti Library, Daily Bhakti Calendar, local 40-day Sankalp, and local Ram Naam Wall as a guest without creating an account.
            </p>
          </section>

          <section id="information-collected" className="privacy-card">
            <h2>2. Information We Collect</h2>
            <p>The platform stores only the data needed to run its devotional features:</p>
            <ul>
              <li>
                <strong>Optional Account &amp; Profile Details:</strong> If you choose to sign in with Google, Supabase Authentication stores your account identifier (UUID), your email address, and your Google display name metadata. A profile record (<code>public.profiles</code>) stores your user ID, optional display name, UI language preference, and timestamps. (Password-based email signup is currently disabled in Production.)
              </li>
              <li>
                <strong>Cloud Jaap, Mala &amp; Digital Jyoti Progress:</strong> For signed-in accounts, Supabase stores lifetime totals (<code>total_jaap</code>, <code>total_mala</code>, <code>current_mala_count</code>, <code>total_jyoti</code>, and sync metadata in <code>public.jaap_stats</code>), daily Jaap counts (<code>public.daily_jaap_stats</code> keyed by calendar date in the <code>Asia/Kolkata</code> timezone), 108-bead completion milestones (<code>public.mala_completions</code>), and batch idempotency identifiers (<code>public.jaap_sync_batches</code>) used to prevent duplicate increments when offline batches retry.
              </li>
              <li>
                <strong>Cloud 40-Day Sankalp &amp; Ram Naam Wall Submissions:</strong> If you start a cloud 40-day Sankalp, we store your start date, daily target (<code>27</code>, <code>54</code>, <code>108</code>, or <code>216</code>), baseline daily count, and timestamps (<code>public.sankalp_plans</code>). If you submit a short devotional note (up to 80 characters) to the Ram Naam Wall, we store the text, moderation status (<code>pending</code>, <code>approved</code>, or <code>rejected</code>), and timestamps (<code>public.ram_wall_submissions</code>). Approved Wall entries display only the devotional text publicly—never your name, email, or Jaap count.
              </li>
              <li>
                <strong>Guest-to-Account Transfer Ledger:</strong> If you sign in while guest Jaap exists on your device and explicitly choose to transfer or merge it, we store a transfer record (<code>public.guest_jaap_imports</code>) containing the migration ID, imported Jaap count, chosen resolution strategy (<code>merge</code> or <code>keep_account</code>), and timestamp so retries never double-count your progress.
              </li>
              <li>
                <strong>Device-Only Features Not Uploaded to Cloud:</strong> Your Daily Bhakti Calendar reflections (<code>maharaj-ji-ram-jyoti-daily-journal-v1</code>) and Bhakti Library bookmarks (<code>mrj-bhakti-bookmarks-v1</code>) remain strictly inside your browser and are not uploaded to Supabase.
              </li>
            </ul>
          </section>

          <section id="guest-local-storage" className="privacy-card">
            <h2>3. Guest Mode and Browser Local Storage</h2>
            <p>
              In Guest mode, no personal data is transmitted to create an account. Your progress is kept locally in your browser&apos;s <code>localStorage</code> and local storage APIs:
            </p>
            <ul>
              <li>
                <strong>Guest Devotional &amp; Preference Keys:</strong> Guest Jaap totals and daily counts (<code>maharaj-ji-ram-jyoti-jaap-v1</code>), local 40-day Sankalp (<code>mrj-40-day-sankalp-v1</code>), private local Ram Naam Wall (<code>mrj-ram-naam-wall-v1</code>), Daily Bhakti Journal (<code>maharaj-ji-ram-jyoti-daily-journal-v1</code>), Bhakti Library bookmarks (<code>mrj-bhakti-bookmarks-v1</code>), language preference (<code>mrj-language</code>), and soft bell preference (<code>mrj-sound</code>).
              </li>
              <li>
                <strong>Sync, Offline &amp; Transfer State:</strong> Pending offline Jaap queues (<code>mrj-offline-jaap-queue-v1</code>, <code>mrj-rejected-offline-jaap-v1</code>, <code>mrj-cloud-offline-snapshot-v1</code>), guest migration/transfer tracking keys (<code>mrj-guest-migration-id-v1</code>, <code>mrj-local-seed-migration-v1</code>, <code>mrj-pending-guest-transfer-v1</code>, <code>mrj-guest-import-decision-v1:*</code>), browser-local <code>BroadcastChannel</code> (<code>mrj-jaap-sync-v1</code>) for multi-tab state alignment, and Supabase client PKCE/session storage keys when signed in.
              </li>
              <li>
                <strong>Offline App Shell Cache:</strong> When enabled in supported browsers, a Service Worker (<code>sw.js</code>, cache <code>maharaj-ji-ram-jyoti-shell-v5</code>) stores static interface files and images offline. It explicitly excludes <code>/api/</code> routes and authenticated requests.
              </li>
            </ul>
            <p>
              <strong>Important Limitation:</strong> Browser-local guest data stays solely on that browser profile. Clearing browser site data, switching browsers or devices, or using private/incognito mode will clear or isolate guest progress unless you save an encrypted or JSON backup file (<code>Download encrypted backup</code> / <code>Download my data</code>) or sign in with Google to transfer progress to your cloud account.
            </p>
            <p>
              <strong>Guest-to-Account Transfer Behavior:</strong> Signing in with Google never silently overwrites existing cloud progress. When saved guest Jaap is present, you are prompted to merge both totals safely, keep only your existing cloud account data, or decide later while keeping guest data intact on your device.
            </p>
          </section>

          <section id="how-we-use" className="privacy-card">
            <h2>4. How We Use Information</h2>
            <p>Information processed by Maharaj Ji Ram Jyoti is used exclusively to provide and protect the devotional experience:</p>
            <ul>
              <li>Authenticating optional user sessions via Supabase Auth (<code>flowType: pkce</code>).</li>
              <li>Recording, synchronizing, and restoring your personal Jaap counts, daily history, completed Malas, Digital Jyotis, and cloud Sankalp targets.</li>
              <li>Displaying non-identifying aggregate community statistics (Global Ram Naam: total Jaap, total Malas, total Jyotis, today&apos;s Jaap, and contributor count) and admin-moderated public Ram Naam Wall entries.</li>
              <li>Enforcing idempotent sync checks, input validation, rate limits, and abuse protection.</li>
            </ul>
          </section>

          <section id="storage-security" className="privacy-card">
            <h2>5. Data Storage and Security</h2>
            <p>
              Cloud account authentication and database tables are hosted on <strong>Supabase</strong> (Mumbai region <code>ap-south-1</code>), and the web application is served over HTTPS through <strong>Vercel</strong> with defensive security headers (including HSTS and <code>X-Frame-Options: DENY</code>).
            </p>
            <p>
              All 10 public database tables enforce PostgreSQL Row Level Security (<code>RLS</code>) so signed-in users can read only their own records, while Jaap increments, guest transfers, Sankalp updates, and Wall submissions run through strict server-side <code>SECURITY DEFINER</code> RPC functions tied to <code>auth.uid()</code>. Optional client-side encrypted personal backups use Web Crypto AES-256-GCM and HMAC-SHA256 with a passphrase chosen on your device (never sent to the server).
            </p>
            <p>
              While reasonable technical safeguards are implemented, no internet service or electronic storage system can be guaranteed immune to risk, and this volunteer project does not claim formal security certifications.
            </p>
          </section>

          <section id="google-sign-in" className="privacy-card">
            <h2>6. Google Sign-In</h2>
            <p>
              Google Sign-In (&ldquo;Continue with Google&rdquo;) is completely optional and handled via standard OAuth 2.0 PKCE authentication through Supabase Auth (<code>https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback</code>).
            </p>
            <p>
              We request only Google&apos;s three basic non-sensitive identity scopes: <strong><code>openid</code></strong>, <strong><code>userinfo.email</code></strong>, and <strong><code>userinfo.profile</code></strong>. Maharaj Ji Ram Jyoti does <strong>not</strong> request or receive access to Gmail, Google Drive, Google Calendar, Contacts, Photos, or any other Google Workspace or private Google data.
            </p>
          </section>

          <section id="data-sharing" className="privacy-card">
            <h2>7. Data Sharing</h2>
            <p>
              We do not sell, rent, or trade user data, and we do not integrate advertising networks or behavioral marketing trackers. Data is transmitted only as needed to operate the application infrastructure:
            </p>
            <ul>
              <li><strong>Vercel:</strong> Delivers static assets, Next.js pages, and health checks over HTTPS.</li>
              <li><strong>Supabase (<code>ap-south-1</code> Mumbai):</strong> Provides authentication, PostgreSQL database hosting, and RLS/RPC APIs when you sign in or view public community aggregates.</li>
              <li><strong>Google:</strong> Processes authentication consent strictly when you choose to sign in with Google.</li>
              <li><strong>Public Community Views:</strong> Anyone visiting the site can view aggregate Global Ram Naam totals (without user identities) and admin-approved Ram Naam Wall entries (devotional text only).</li>
            </ul>
          </section>

          <section id="data-retention" className="privacy-card">
            <h2>8. Data Retention</h2>
            <p>
              Browser-local guest data, journal notes, and bookmarks remain on your device until you clear your browser storage or trigger in-app deletion controls.
            </p>
            <p>
              Cloud Jaap progress, Sankalp plans, Ram Naam Wall submissions, and authentication records remain stored in Supabase while the service operates, or until you delete your personal seva records as described in Section 9. There is currently no automated inactivity-based auto-deletion schedule in the application code.
            </p>
          </section>

          <section id="account-deletion" className="privacy-card">
            <h2>9. Account and Data Deletion</h2>
            <p>You can export or clear your personal seva data directly from the <Link href="/#privacy-controls">Privacy &amp; Data controls</Link> section on the home page:</p>
            <ul>
              <li>
                <strong>Export / Local Backup:</strong> Use &ldquo;Download my data&rdquo; (JSON) or &ldquo;Download encrypted backup&rdquo; (<code>MRJ-PERSONAL-BACKUP-V1</code>) to export your Jaap, Sankalp, and Ram Naam Wall data at any time.
              </li>
              <li>
                <strong>Self-Service Personal Seva Data Deletion (Signed-In Users):</strong> Clicking &ldquo;Delete my personal seva data&rdquo; calls <code>delete_my_personal_seva_data()</code>, permanently deleting your cloud Ram Naam Wall submissions, cloud 40-day Sankalp plan, guest import records, Mala completions, daily Jaap stats, batch sync history, Jaap events, and <code>jaap_stats</code> row, as well as clearing the local Jaap, Sankalp, and Ram Naam Wall cache on that browser.
              </li>
              <li>
                <strong>Verified Deletion Limitation:</strong> As disclosed in the confirmation dialog, self-service deletion removes your devotional seva records but <strong>retains your underlying Supabase Auth login account (<code>auth.users</code>) and basic <code>profiles</code> row</strong> (<code>auth_account_retained: true</code>). Full self-service deletion of the underlying authentication account is not currently implemented in the web UI. Browser-only items such as the Daily Bhakti Journal and bookmarks can be cleared anytime via your browser site-data settings.
              </li>
            </ul>
          </section>

          <section id="childrens-privacy" className="privacy-card">
            <h2>10. Children&apos;s Privacy</h2>
            <p>
              Maharaj Ji Ram Jyoti contains no commercial offers, ads, or social messaging, and can be used without providing any personal details in Guest mode. Because the platform does not verify the age of visitors, anyone below the minimum digital consent age in their jurisdiction should sign in with a Google account only with parental or guardian guidance.
            </p>
          </section>

          <section id="policy-updates" className="privacy-card">
            <h2>11. Policy Updates</h2>
            <p>
              This Privacy Policy may be revised if authentication options, data controls, or platform features change. Any updates will be published on this <code>/privacy</code> page with a revised &ldquo;Last Updated&rdquo; date.
            </p>
          </section>

          <section id="contact" className="privacy-card">
            <h2>12. Contact</h2>
            <p>
              Maharaj Ji Ram Jyoti is maintained independently by a volunteer maintainer for devotional seva (no corporate entity, ashram office, street address, or telephone line exists).
            </p>
            <p>
              No separate custom-domain support email address is configured in the platform codebase. Devotees using Google Sign-In can view the maintainer&apos;s configured <strong>User Support Email</strong> directly on the Google OAuth consent screen before continuing, and can manage or delete stored seva data directly from <Link href="/#privacy-controls">Privacy &amp; Data controls</Link>.
            </p>
          </section>
        </article>
      </main>

      <footer className="site-footer">
        <Link className="footer-brand" href="/">
          <BrandLogo variant="footer" showTagline={true} />
        </Link>
        <p>An independent devotional seva. Not an official website of any ashram or trust.</p>
        <nav className="footer-links" aria-label="Footer links">
          <Link href="/">Ram Naam Jaap Home</Link>
          <Link href="/#privacy-controls">Data &amp; Privacy Controls</Link>
          <Link href="/privacy" aria-current="page">Privacy Policy</Link>
        </nav>
        <div className="footer-bottom">
          <span>© 2026 Maharaj Ji Ram Jyoti · Built with reverence and care</span>
          <span>राम राम 🙏</span>
        </div>
      </footer>
    </div>
  );
}
