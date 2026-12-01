import React from 'react';
import styles from './Controls.module.css';

export const ChipToggle: React.FC<{
  selected: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ selected, onToggle, children }) => {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={`${styles.chip} ${selected ? styles.chipActive : ''}`}
    >
      {children}
    </button>
  );
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className={styles.segmented} role="group" aria-label={ariaLabel}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`${styles.segBtn} ${active ? styles.segActive : ''}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export const ToggleSwitch: React.FC<{
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}> = ({ id, checked, onChange, label }) => {
  return (
    <label htmlFor={id} className={styles.toggleRow}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`${styles.track} ${checked ? styles.trackOn : ''}`}
      >
        <span className={styles.thumb} />
      </span>
      <span className={styles.toggleLabel}>{label}</span>
    </label>
  );
};

export const Tooltip: React.FC<{
  text: string;
  children: React.ReactNode;
}> = ({ text, children }) => {
  return (
    <span className={styles.tooltipWrap}>
      {children}
      <span role="tooltip" className={styles.tooltipBox}>
        {text}
      </span>
    </span>
  );
};
