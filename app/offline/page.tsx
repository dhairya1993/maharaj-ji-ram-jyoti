import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Offline | Maharaj Ji Ram Jyoti',
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#faf7ef', color: '#18372f', textAlign: 'center' }}>
    <section style={{ maxWidth: 540 }}>
      <div style={{ display: 'inline-flex', padding: 4, borderRadius: '50%', border: '2px solid #c99b52', background: '#18372f', marginBottom: 12 }}>
        <Image
          src="/images/maharaj-ji-emblem.webp"
          alt="Neem Karoli Baba Maharaj Ji"
          width={68}
          height={68}
          unoptimized
          style={{ borderRadius: '50%', display: 'block' }}
        />
      </div>
      <h1 style={{ fontSize: 32, fontWeight: 400, margin: '8px 0' }}>राम राम 🙏</h1>
      <p lang="hi" style={{ lineHeight: 1.8 }}>आप अभी ऑफलाइन हैं। पूरा राम नाम जाप अनुभव लोड करने और खाते का डेटा सिंक करने के लिए कृपया इंटरनेट से जुड़ें। पहले से लोड की गई सुविधाओं के अलावा क्लाउड जाप के लिए इंटरनेट आवश्यक है।</p>
      <p style={{ lineHeight: 1.8 }}>You are offline. Please reconnect to the internet to load the full Jaap experience and synchronize account data. Offline Jaap remains saved on this device.</p>
      <p lang="gu" style={{ lineHeight: 1.8 }}>તમે હાલ ઑફલાઇન છો. સંપૂર્ણ જાપ અનુભવ અને એકાઉન્ટ ડેટા સિંક કરવા માટે ઇન્ટરનેટથી જોડાઓ. ગેસ્ટ મોડમાં અગાઉથી લોડ થયેલી સુવિધાઓ સિવાય Cloud Jaap માટે Internet જરૂરી છે.</p>
      <Link href="/" style={{ display: 'inline-block', marginTop: 14, padding: '12px 22px', borderRadius: 30, background: '#18372f', color: '#fff', textDecoration: 'none' }}>पुनः प्रयास करें · Try again · ફરી પ્રયાસ કરો</Link>
    </section>
  </main>;
}
