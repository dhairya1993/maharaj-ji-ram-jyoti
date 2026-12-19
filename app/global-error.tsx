'use client';

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="hi">
      <body
        style={{
          margin: 0,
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
        <main
          role="alert"
          aria-live="polite"
          style={{
            maxWidth: 520,
            width: '100%',
            background: '#fffdf8',
            border: '1px solid #e8e1d4',
            borderRadius: 18,
            padding: '32px 22px',
          }}
        >
          <p style={{ fontSize: 12, letterSpacing: 2, color: '#7c5b24', margin: '0 0 8px', fontFamily: 'Arial, sans-serif' }}>
            MAHARAJ JI RAM JYOTI
          </p>
          <h1 style={{ fontSize: 28, fontWeight: 400, margin: '8px 0 12px', color: '#18372f' }}>
            राम राम 🙏
          </h1>
          <p lang="hi" style={{ lineHeight: 1.8, margin: '0 0 10px' }}>
            अस्थायी तकनीकी त्रुटि हुई है। कृपया पृष्ठ को पुनः लोड करें।
          </p>
          <p style={{ lineHeight: 1.8, color: '#4e5c52', fontSize: 14, margin: '0 0 18px' }}>
            A temporary application error occurred. Please reload or retry safely.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              minHeight: 44,
              padding: '10px 22px',
              borderRadius: 30,
              border: '1px solid #18372f',
              background: '#18372f',
              color: '#fff',
              fontFamily: 'Arial, sans-serif',
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            पुनः प्रयास करें · Try again
          </button>
        </main>
      </body>
    </html>
  );
}
