import Image from 'next/image';

type BrandLogoProps = {
  variant?: 'header' | 'footer' | 'compact';
  showTagline?: boolean;
};

export default function BrandLogo({ variant = 'header', showTagline = true }: BrandLogoProps) {
  const size = variant === 'compact' ? 34 : variant === 'footer' ? 42 : 40;
  return (
    <span className={`brand-lockup brand-lockup-${variant}`}>
      <span className="brand-emblem" aria-hidden="true">
        <Image
          src="/images/maharaj-ji-emblem.webp"
          alt=""
          width={size}
          height={size}
          sizes={`${size}px`}
          priority={variant === 'header'}
          className="brand-emblem-img"
        />
        <span className="brand-emblem-dot" title="Shri Ram Jyoti" />
      </span>
      <span className="brand-copy">
        <strong>MAHARAJ JI</strong>
        <small>RAM JYOTI</small>
        {showTagline && <em className="brand-tagline">Dedicated to Neem Karoli Baba Maharaj Ji</em>}
      </span>
    </span>
  );
}
