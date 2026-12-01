import React from 'react';

export const BrandMark: React.FC<{ size?: number; showWordmark?: boolean }> = ({
  size = 24,
  showWordmark = true,
}) => {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        color: 'var(--text)',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M19.5 5.2C14.1 5.2 9.4 9.1 8.5 14.5C7.6 19.9 10.9 24 16.2 24C19.6 24 22.3 22.3 23.6 19.6C20.3 20.5 16.7 18.8 15.5 15.6C14.1 12 16 7.8 19.5 5.2Z"
          fill="#E9B872"
        />
        <path
          d="M6.5 10.5C9.4 8.2 12.8 7.5 15.6 8.2"
          stroke="#ECE7DB"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: '1.125rem',
            fontWeight: 500,
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          calma
        </span>
      )}
    </span>
  );
};
