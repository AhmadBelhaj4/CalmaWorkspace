import React from 'react';
import { useCountUp } from '../common/MotionHooks';
import { formatCurrency } from '../../domain/formatters';
import type { PriceBreakdown } from '../../types/domain';

export const PriceBreakdownCard: React.FC<{ price: PriceBreakdown }> = ({ price }) => {
  const animatedTotal = useCountUp(price.finalPrice, 320);

  return (
    <div
      style={{
        background: 'var(--surface-elevated)',
        border: '1px solid var(--border-strong)',
        borderRadius: 'var(--radius-md)',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        fontSize: '0.88rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
        <span>Tarif horaire</span>
        <span className="tabular">{formatCurrency(price.hourlyRate)} / h</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
        <span>Plafond Journée complète</span>
        <span className="tabular">{formatCurrency(price.dailyRate)}</span>
      </div>
      {price.appliedMode !== 'journee' && (
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text)' }}>
          <span>
            Calcul ({price.hours} h × {formatCurrency(price.hourlyRate)})
          </span>
          <span className="tabular">{formatCurrency(price.hourlySubtotal)}</span>
        </div>
      )}
      {price.appliedMode === 'plafond_journee' && (
        <div style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 500 }}>
          Plafond journalier appliqué automatiquement
        </div>
      )}
      {price.appliedMode === 'journee' && (
        <div style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 500 }}>
          Forfait Journée complète appliqué
        </div>
      )}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          borderTop: '1px dashed var(--border-strong)',
          paddingTop: 10,
          marginTop: 4,
        }}
      >
        <span style={{ fontWeight: 500 }}>Total à régler</span>
        <strong
          className="tabular"
          style={{ fontSize: '1.35rem', fontWeight: 500, color: 'var(--accent)' }}
        >
          {formatCurrency(animatedTotal)}
        </strong>
      </div>
    </div>
  );
};
