'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function AppError({ error, reset }: ErrorPageProps) {
  const router = useRouter();

  useEffect(() => {
    // Log only non-sensitive digest metadata in development if present.
    if (process.env.NODE_ENV !== 'production' && error?.digest) {
      console.error('Application boundary caught error digest:', error.digest);
    }
  }, [error]);

  function handleRetry() {
    router.refresh();
    reset();
  }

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
        role="alert"
        aria-live="polite"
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
        <h1 style={{ fontSize: 28, fontWeight: 400, margin: '8px 0 12px', color: '#18372f' }}>
          राम राम 🙏
        </h1>
        <p lang="hi" style={{ lineHeight: 1.8, color: '#26342d', margin: '0 0 10px' }}>
          क्षमा करें, पृष्ठ लोड करते समय एक अस्थायी त्रुटि हुई। आपका डिवाइस डेटा सुरक्षित है; कृपया पुनः प्रयास करें।
        </p>
        <p style={{ lineHeight: 1.8, color: '#4e5c52', fontSize: 14, margin: '0 0 10px' }}>
          Something unexpected interrupted this view. Your saved Jaap progress on this device remains safe. Please try again.
        </p>
        <p lang="gu" style={{ lineHeight: 1.8, color: '#4e5c52', fontSize: 14, margin: '0 0 20px' }}>
          માફ કરશો, અચાનક ટેકનિકલ અડચણ આવી. તમારા ડિવાઇસ પરનો જાપ ડેટા સુરક્ષિત છે; કૃપા કરીને ફરી પ્રયાસ કરો.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
          <button
            type="button"
            onClick={handleRetry}
            style={{
              minHeight: 44,
              padding: '10px 22px',
              borderRadius: 30,
              border: '1px solid #e9ce96',
              background: 'linear-gradient(135deg, #e2c17e, #c9994e)',
              color: '#20382d',
              fontFamily: 'Arial, sans-serif',
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            पुनः प्रयास करें · Retry · ફરી પ્રયાસ કરો
          </button>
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
            मुख्य पृष्ठ · Home · મુખ્ય પૃષ્ઠ
          </Link>
        </div>
      </section>
    </main>
  );
}
