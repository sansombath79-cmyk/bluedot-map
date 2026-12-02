import React from 'react';

export const BLUE_DOT_LOGO_SVG_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="bdGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="55%" stop-color="#0ea5e9"/>
          <stop offset="100%" stop-color="#0284c7"/>
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#bdGrad)"/>
      <circle cx="32" cy="32" r="23" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="2"/>
      <path d="M35 14L20 34h10l-3 16 17-22H33l2-14z" fill="#ffffff"/>
    </svg>`
  );

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-9 h-9 rounded-full object-contain',
  alt = 'Blue Dot EV'
}) => {
  return (
    <img
      src="/brand-logo.jpg"
      alt={alt}
      onError={(e) => {
        const img = e.currentTarget;
        img.onerror = null;
        img.src = BLUE_DOT_LOGO_SVG_URI;
      }}
      className={className}
    />
  );
};
