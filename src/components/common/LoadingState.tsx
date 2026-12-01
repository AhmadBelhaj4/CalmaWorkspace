import React from 'react';
import styles from './States.module.css';

export const LoadingState: React.FC<{ label?: string; rows?: number }> = ({
  label = 'Chargement en cours',
  rows = 3,
}) => {
  return (
    <div className={styles.skeletonList} role="status" aria-live="polite" aria-label={label}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className={styles.skeletonCard}>
          <div className={styles.shimmerLine} style={{ width: '38%', height: 18 }} />
          <div className={styles.shimmerLine} style={{ width: '74%' }} />
          <div className={styles.shimmerLine} style={{ width: '52%' }} />
        </div>
      ))}
    </div>
  );
};
