import type { Metadata } from 'next';
import Link from 'next/link';
import { Flame } from 'lucide-react';
import { getPublicSiteUrl } from '@/lib/site-url.js';

const publicSiteUrl = getPublicSiteUrl();

const pageTitle = 'Privacy Policy | Maharaj Ji Ram Jyoti';
const pageDescription =
  'Privacy Policy for Maharaj Ji Ram Jyoti — transparent disclosures on Guest local browser storage, optional sign-in, Supabase cloud Jaap storage, JSON export, and deletion limits.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...(publicSiteUrl ? { alternates: { canonical: '/privacy' } } : {}),
  robots: {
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
    siteName: 'Maharaj Ji Ram Jyoti',
    ...(publicSiteUrl ? { url: `${publicSiteUrl}/privacy` } : {}),
  },
  twitter: {
    card: 'summary',
    title: pageTitle,
    description: pageDescription,
  },
};

const POLICY_SECTIONS = [
  { id: 'introduction', label: '1. Introduction' },
  { id: 'information-collected', label: '2. Information We Collect' },
  { id: 'guest-local-storage', label: '3. Guest Mode & Local Browser Storage' },
  { id: 'how-we-use', label: '4. How We Use Information' },
  { id: 'storage-security', label: '5. Cloud Storage & Security' },
  { id: 'google-sign-in', label: '6. Optional Sign-In & Google OAuth' },
  { id: 'data-sharing', label: '7. Data Sharing & Third Parties' },
  { id: 'data-retention', label: '8. Data Retention' },
  { id: 'data-deletion', label: '9. JSON Export & Data Deletion Limitations' },
  { id: 'childrens-privacy', label: "10. Children's Privacy" },
  { id: 'policy-updates', label: '11. Policy Updates' },
  { id: 'contact', label: '12. Contact' },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="privacy-shell">
      <a className="skip-link" href="#main-content">
        Skip to Privacy Policy
      </a>

      <header className="site-header">
        <Link className="brand" href="/" aria-label="Maharaj Ji Ram Jyoti home">
          <span className="brand-mark">
            <Flame size={22} strokeWidth={1.7} />
          </span>
          <span className="brand-copy">
            <strong>MAHARAJ JI</strong>
            <small>RAM JYOTI</small>
          </span>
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
            Maharaj Ji Ram Jyoti is an independent, non-commercial digital seva inspired by Neem Karoli Baba Maharaj Ji. This policy explains what remains strictly in your browser, what is saved if you optionally sign in, and how exports and deletions work.
          </p>
          <p className="privacy-hero-trilingual" lang="hi">
            यह स्वतंत्र एवं निःशुल्क भक्ति सेवा बिना खाता बनाए भी चलती है; वैकल्पिक साइन-इन चुनने पर केवल आपकी जाप-प्रगति और आवश्यक खाता विवरण सुरक्षित रखे जाते हैं।
          </p>
          <p className="privacy-hero-trilingual" lang="gu">
            આ સ્વતંત્ર અને નિઃશુલ્ક ભક્તિ સેવા ખાતું બનાવ્યા વિના પણ ચાલે છે; વૈકલ્પિક સાઇન-ઇન પસંદ કરવા પર માત્ર તમારી જાપ પ્રગતિ અને જરૂરી ખાતા વિગતો સુરક્ષિત રાખવામાં આવે છે.
          </p>
          <div className="privacy-meta-strip">
            <span>Effective Date: December 29, 2026</span>
            <span>Last Updated: December 29, 2026</span>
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
              <strong>Maharaj Ji Ram Jyoti</strong> is a free, independent, non-commercial devotional web application with no advertisements, paid subscriptions, donation checkout, or third-party ad tracking. It is not an official website of any ashram or temple trust.
            </p>
            <p>
              You may chant Shri Ram Naam, count 108-bead Malas and Digital Diya / Jyoti milestones, use the Bhakti Library, keep a local 40-day Sankalp, maintain a private Daily Bhakti Journal, and write on a device-local Ram Naam Wall without signing in.
            </p>
          </section>

          <section id="information-collected" className="privacy-card">
            <h2>2. Information We Collect</h2>
            <p>Only the minimum information required to operate the devotional tools is collected:</p>
            <ul>
              <li>
                <strong>Optional Account &amp; Profile Details:</strong> When you choose to create an account or sign in through Supabase Authentication, Supabase stores your account identifier (UUID), email address, and basic profile metadata (such as your optional display name and language preference in <code>public.profiles</code>).
              </li>
              <li>
                <strong>Ram Naam Jaap, Mala &amp; Digital Diya Progress:</strong> Each completed 108-bead Mala illuminates one Digital Diya (Digital Jyoti). For signed-in accounts, the database records lifetime Jaap, completed Mala, Digital Diya, and current Mala counts, daily Jaap totals attributed by <code>Asia/Kolkata</code> calendar date, Mala completion milestones, and unique request identifiers used to prevent duplicate increments.
              </li>
              <li>
                <strong>Cloud 40-Day Sankalp &amp; Ram Naam Wall Submissions:</strong> If a signed-in user starts a cloud 40-day Sankalp, we store the start date, daily Jaap target (27, 54, 108, or 216), and starting-day baseline count. If a signed-in user submits a devotional note (up to 80 characters) to the community Ram Naam Wall, the note and moderation status (pending, approved, or rejected) are stored for review. Public Wall entries display only approved devotional text—never your name, email address, or Jaap counts.
              </li>
              <li>
                <strong>Guest-to-Account Import Ledger:</strong> If saved guest Jaap progress is imported into a signed-in account, a one-time transfer record (migration identifier and imported total) prevents duplicate imports if the action is retried.
              </li>
              <li>
                <strong>Offline Queue (Signed-In Sessions):</strong> If you record Jaap while signed in and temporarily offline, pending increments are queued locally in your browser with unique request identifiers and account association so they sync idempotently when the same account reconnects.
              </li>
              <li>
                <strong>Device-Only Journal &amp; Bookmarks:</strong> Daily Bhakti Calendar reflections and Bhakti Library bookmarks remain strictly inside your browser and are not uploaded to cloud storage.
              </li>
            </ul>
          </section>

          <section id="guest-local-storage" className="privacy-card">
            <h2>3. Guest Mode &amp; Local Browser Storage</h2>
            <p>
              In Guest mode, no account is created and your Jaap progress stays on your own device using browser local storage. Browser storage holds your guest Jaap totals and daily counts, local 40-day Sankalp plan, private device-local Ram Naam Wall entries, Daily Bhakti Journal reflections, Bhakti Library bookmarks, selected UI language, soft bell sound preference, offline signed-in Jaap queue state when applicable, and Supabase authentication session storage when signed in.
            </p>
            <p>
              When supported by your browser, the optional offline Service Worker caches static application shell pages and icons locally so the interface remains accessible on intermittent connections.
            </p>
            <p>
              <strong>Device Storage Limitation:</strong> Guest data exists only inside that specific browser profile. Clearing browser site data, switching devices or browsers, or using private/incognito browsing will clear or isolate local progress unless you export a JSON copy or sign in to sync.
            </p>
          </section>

          <section id="how-we-use" className="privacy-card">
            <h2>4. How We Use Information</h2>
            <ul>
              <li>To operate local and cloud Ram Naam Jaap counters, 108-bead Mala tracking, Digital Diya / Jyoti milestones, and 40-day Sankalp progress.</li>
              <li>To authenticate optional user sessions via Supabase Authentication and synchronize cloud Jaap safely with idempotency protection.</li>
              <li>To compute non-identifying community totals for the Global Ram Naam counter and moderate public Ram Naam Wall submissions.</li>
            </ul>
          </section>

          <section id="storage-security" className="privacy-card">
            <h2>5. Cloud Storage &amp; Security</h2>
            <p>
              Optional cloud accounts and devotional tables are hosted on <strong>Supabase</strong> (Mumbai region <code>ap-south-1</code>), and the website is delivered over HTTPS by <strong>Vercel</strong> with defensive HTTP response headers (such as <code>X-Frame-Options: DENY</code>, <code>X-Content-Type-Options: nosniff</code>, <code>Referrer-Policy</code>, and HSTS in production).
            </p>
            <p>
              Database tables enforce PostgreSQL Row Level Security (<code>RLS</code>) so signed-in devotees can access only their own records, while Jaap increments, guest snapshot imports, Sankalp updates, Wall submissions, and seva-data deletions run through server-side <code>SECURITY DEFINER</code> functions bound to <code>auth.uid()</code>.
            </p>
            <p>
              Although reasonable safeguards are applied, no online system or storage mechanism can be guaranteed immune to all risks, and this volunteer project makes no formal security certification claims.
            </p>
          </section>

          <section id="google-sign-in" className="privacy-card">
            <h2>6. Optional Sign-In &amp; Google OAuth</h2>
            <p>
              Signing in is completely optional. Where account sign-in is enabled, the application integrates with Supabase Authentication supporting optional email/password authentication and optional Google OAuth 2.0 Sign-In using PKCE flow through the Supabase project callback.
            </p>
            <p>
              When you choose &ldquo;Continue with Google,&rdquo; authentication receives only basic identity and sign-in information provided by Google (account identifier, email address, and basic display profile) to establish your Supabase session. Maharaj Ji Ram Jyoti does <strong>not</strong> request access to Gmail, Google Drive, Google Calendar, Contacts, Photos, or any other private Google Workspace data.
            </p>
          </section>

          <section id="data-sharing" className="privacy-card">
            <h2>7. Data Sharing &amp; Third Parties</h2>
            <p>We do not sell, rent, or trade user data, and we do not use advertising SDKs or behavioral analytics networks. Data is processed only by core infrastructure providers needed to run the app:</p>
            <ul>
              <li><strong>Vercel:</strong> Delivers application pages and static assets over HTTPS.</li>
              <li><strong>Supabase (<code>ap-south-1</code> Mumbai):</strong> Hosts optional authentication and PostgreSQL cloud database storage.</li>
              <li><strong>Google:</strong> Processes OAuth sign-in consent only if you choose to sign in with a Google account.</li>
              <li><strong>Public Community Views:</strong> Visitors can view aggregate Global Ram Naam counts (no individual histories) and moderator-approved Ram Naam Wall text (no user identities).</li>
            </ul>
          </section>

          <section id="data-retention" className="privacy-card">
            <h2>8. Data Retention</h2>
            <p>
              Browser-local guest data, journal notes, and bookmarks stay on your device until you clear your browser storage or use the in-app deletion controls.
            </p>
            <p>
              Cloud Jaap progress, Sankalp plans, Ram Naam Wall submissions, and authentication records remain stored in Supabase while the platform operates, or until you delete your personal seva records as described in Section 9. There is currently no automated inactivity-based auto-deletion timer in the codebase.
            </p>
          </section>

          <section id="data-deletion" className="privacy-card">
            <h2>9. JSON Export &amp; Data Deletion Limitations</h2>
            <p>
              You can manage your stored seva records directly in the <Link href="/#privacy-controls">Data &amp; Privacy Controls</Link> section on the home page:
            </p>
            <ul>
              <li>
                <strong>Download My Data (JSON Export):</strong> Clicking &ldquo;Download my data&rdquo; generates a plain JSON file (<code>maharaj-ji-ram-jyoti-my-data.json</code>) in your browser containing your current Jaap state, local and cloud Sankalp records, and local and cloud Ram Naam Wall submissions. It does not include authentication passwords or credentials.
              </li>
              <li>
                <strong>Delete Personal Seva Data (Signed-In Users):</strong> Clicking &ldquo;Delete my personal seva data&rdquo; invokes the database function <code>delete_my_personal_seva_data()</code>, permanently deleting your cloud Ram Naam Wall submissions, cloud 40-day Sankalp plan, guest import ledger, Mala completions, daily Jaap stats, batch sync records, Jaap events, and lifetime Jaap stats row, while also clearing your browser&apos;s local Jaap, Sankalp, and Ram Naam Wall data and resetting active counters.
              </li>
              <li>
                <strong>Important Deletion Limitation (Auth Account Retained):</strong> Deleting personal seva data removes your devotional activity records, but <strong>retains your underlying Supabase Authentication login account (<code>auth.users</code>) and basic <code>profiles</code> record</strong>. Full self-service deletion of the underlying authentication account is not currently implemented in the web interface.
              </li>
              <li>
                <strong>Device-Only Journal &amp; Bookmarks:</strong> Daily Bhakti Journal reflections and Bhakti Library bookmarks are stored solely in your browser and can be cleared anytime using your browser&apos;s clear-site-data settings.
              </li>
            </ul>
          </section>

          <section id="childrens-privacy" className="privacy-card">
            <h2>10. Children&apos;s Privacy</h2>
            <p>
              Maharaj Ji Ram Jyoti contains no commercial offers, advertisements, or user-to-user chat, and Guest mode requires zero personal details. Because the site does not perform age verification, visitors under the applicable minimum digital consent age should create or sign in to an optional account only with parent or guardian permission.
            </p>
          </section>

          <section id="policy-updates" className="privacy-card">
            <h2>11. Policy Updates</h2>
            <p>
              This Privacy Policy may be updated whenever authentication behavior, storage, or privacy controls change on the platform. Updates are published on this <code>/privacy</code> route with an updated &ldquo;Last Updated&rdquo; date.
            </p>
          </section>

          <section id="contact" className="privacy-card">
            <h2>12. Contact</h2>
            <p>
              Maharaj Ji Ram Jyoti is maintained independently by a volunteer maintainer as a non-commercial devotional seva (there is no ashram office, corporate entity, postal address, or phone line).
            </p>
            <p>
              No separate custom-domain support email is published in the application codebase. Users signing in with Google can review the maintainer&apos;s support email shown on the Google OAuth consent screen before continuing, and can export or delete seva records directly from <Link href="/#privacy-controls">Data &amp; Privacy Controls</Link>.
            </p>
          </section>
        </article>
      </main>

      <footer className="site-footer">
        <Link className="footer-brand" href="/">
          <Flame size={18} /> MAHARAJ JI RAM JYOTI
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
