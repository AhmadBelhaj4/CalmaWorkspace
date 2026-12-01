import React from 'react';
import styles from './States.module.css';

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => {
  return (
    <div className={styles.stateBox}>
      <svg width="56" height="44" viewBox="0 0 56 44" fill="none" aria-hidden="true">
        <rect
          x="4"
          y="6"
          width="48"
          height="32"
          rx="6"
          stroke="rgba(236, 231, 219, 0.22)"
          strokeWidth="1.4"
        />
        <line
          x1="12"
          y1="16"
          x2="34"
          y2="16"
          stroke="#E9B872"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="12"
          y1="24"
          x2="44"
          y2="24"
          stroke="rgba(236, 231, 219, 0.16)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="12"
          y1="30"
          x2="26"
          y2="30"
          stroke="rgba(236, 231, 219, 0.16)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <p className={styles.emptyTitle}>{title}</p>
      {description && <p className={styles.stateText}>{description}</p>}
      {action && <div className={styles.actionWrap}>{action}</div>}
    </div>
  );
};
