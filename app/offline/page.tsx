import Link from 'next/link';

export default function OfflinePage() {
  return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#faf7ef', color: '#18372f', textAlign: 'center' }}>
    <section style={{ maxWidth: 520 }}>
      <div style={{ fontSize: 48, color: '#c99b52' }}>🪔</div>
      <h1 style={{ fontSize: 32, fontWeight: 400 }}>राम राम 🙏</h1>
      <p style={{ lineHeight: 1.8 }}>You are offline. Please reconnect to the internet to load the full Jaap experience and synchronize account data.</p>
      <p style={{ lineHeight: 1.8 }}>ગેસ્ટ મોડમાં અગાઉથી લોડ થયેલી સુવિધાઓ સિવાય Cloud Jaap માટે Internet જરૂરી છે.</p>
      <Link href="/" style={{ display: 'inline-block', marginTop: 12, padding: '12px 22px', borderRadius: 30, background: '#18372f', color: '#fff', textDecoration: 'none' }}>Try again</Link>
    </section>
  </main>;
}
