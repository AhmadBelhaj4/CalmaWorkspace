import React from 'react';
import styles from './Badge.module.css';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export const Badge: React.FC<{
  tone?: BadgeTone;
  withDot?: boolean;
  children: React.ReactNode;
}> = ({ tone = 'neutral', withDot = false, children }) => {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {withDot && <span className={styles.dot} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
};
