import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './Accordion.module.css';

export interface AccordionItem {
  id: string;
  question: string;
  answer: string;
}

export const Accordion: React.FC<{ items: AccordionItem[] }> = ({ items }) => {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className={styles.list}>
      {items.map((item) => {
        const expanded = openId === item.id;
        return (
          <div key={item.id} className={styles.item}>
            <button
              type="button"
              id={`acc-btn-${item.id}`}
              aria-expanded={expanded}
              aria-controls={`acc-panel-${item.id}`}
              className={styles.trigger}
              onClick={() => setOpenId(expanded ? null : item.id)}
            >
              <span>{item.question}</span>
              <ChevronDown
                size={18}
                strokeWidth={1.5}
                className={`${styles.icon} ${expanded ? styles.iconOpen : ''}`}
                aria-hidden="true"
              />
            </button>
            {expanded && (
              <div
                id={`acc-panel-${item.id}`}
                role="region"
                aria-labelledby={`acc-btn-${item.id}`}
                className={styles.panel}
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
