import Image from 'next/image';
import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: '#faf7ef',
        color: '#18372f',
        textAlign: 'center',
        fontFamily: "Georgia, 'Noto Serif Devanagari', 'Noto Sans Gujarati', serif",
      }}
    >
      <section
        style={{
          maxWidth: 540,
          width: '100%',
          background: '#fffdf8',
          border: '1px solid #e8e1d4',
          borderRadius: 18,
          padding: '32px 22px',
          boxShadow: '0 14px 36px rgba(39, 51, 40, 0.06)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: '50%',
            border: '2px solid #c99b52',
            background: '#18372f',
            marginBottom: 14,
          }}
        >
          <Image
            src="/images/maharaj-ji-emblem.webp"
            alt="Neem Karoli Baba Maharaj Ji"
            width={64}
            height={64}
            unoptimized
            style={{ borderRadius: '50%', display: 'block' }}
          />
        </div>
        <p style={{ fontSize: 11, letterSpacing: 2, color: '#7c5b24', margin: '0 0 6px', fontFamily: 'Arial, sans-serif' }}>
          404 · PAGE NOT FOUND
        </p>
        <h1 style={{ fontSize: 28, fontWeight: 400, margin: '8px 0 12px', color: '#18372f' }}>
          राम राम · यह पृष्ठ उपलब्ध नहीं है
        </h1>
        <p lang="hi" style={{ lineHeight: 1.8, color: '#26342d', margin: '0 0 10px' }}>
          आप जो पृष्ठ खोज रहे हैं वह उपलब्ध नहीं है। श्री राम नाम जाप के लिए मुख्य पृष्ठ पर लौटें।
        </p>
        <p style={{ lineHeight: 1.8, color: '#4e5c52', fontSize: 14, margin: '0 0 10px' }}>
          The page you are looking for could not be found. Return home to continue Ram Naam Jaap.
        </p>
        <p lang="gu" style={{ lineHeight: 1.8, color: '#4e5c52', fontSize: 14, margin: '0 0 20px' }}>
          તમે શોધી રહેલું પૃષ્ઠ ઉપલબ્ધ નથી. શ્રી રામ નામ જાપ ચાલુ રાખવા મુખ્ય પૃષ્ઠ પર જાઓ.
        </p>
        <Link
          href="/"
          style={{
            minHeight: 44,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px 22px',
            borderRadius: 30,
            background: '#18372f',
            color: '#fff',
            textDecoration: 'none',
            fontFamily: 'Arial, sans-serif',
            fontSize: 13,
          }}
        >
          मुख्य पृष्ठ पर जाएँ · Return Home · મુખ્ય પૃષ્ઠ પર જાઓ
        </Link>
      </section>
    </main>
  );
}
