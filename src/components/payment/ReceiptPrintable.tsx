import React from 'react';
import { Printer } from 'lucide-react';
import {
  formatCurrency,
  formatDateFr,
  formatDateTimeFr,
  formatMinutesToTime,
  PAYMENT_METHOD_LABELS,
} from '../../domain/formatters';
import type { Payment } from '../../types/domain';
import { BrandMark } from '../common/BrandMark';
import { Button } from '../common/Button';
import styles from './ReceiptPrintable.module.css';

export const ReceiptPrintable: React.FC<{ payment: Payment }> = ({ payment }) => {
  return (
    <div className={`${styles.wrap} print-only-container`}>
      <div className={styles.ticket}>
        <div className={styles.perforationTop} aria-hidden="true" />

        <div className={styles.inner}>
          <div className={styles.head}>
            <div>
              <BrandMark size={20} />
              <p className={styles.sub}>Reçu officiel de paiement</p>
            </div>
            <div className={styles.numBlock}>
              <span className={`${styles.receiptNum} mono`}>{payment.receiptNumber}</span>
              <span className={styles.dateMeta}>{formatDateTimeFr(payment.paidAt)}</span>
            </div>
          </div>

          <div className={styles.divider} />

          <div className={styles.grid}>
            <div>
              <span className={styles.label}>Client</span>
              <strong className={styles.val}>{payment.userNameSnapshot}</strong>
            </div>
            <div>
              <span className={styles.label}>Salle</span>
              <strong className={styles.val}>{payment.roomNameSnapshot}</strong>
            </div>
            <div>
              <span className={styles.label}>Date & créneau</span>
              <span className={`${styles.val} tabular`}>
                {formatDateFr(payment.reservationDate)} ·{' '}
                {formatMinutesToTime(payment.startMinutes)}–{formatMinutesToTime(payment.endMinutes)}
              </span>
            </div>
            <div>
              <span className={styles.label}>Mode de règlement</span>
              <strong className={styles.val}>{PAYMENT_METHOD_LABELS[payment.method]}</strong>
            </div>
          </div>

          <div className={styles.divider} />

          <div className={styles.totalRow}>
            <span>Montant encaissé</span>
            <strong className={`${styles.totalAmt} mono`}>
              {formatCurrency(payment.amount)}
            </strong>
          </div>

          <p className={styles.footnote}>
            Calma WorkSpace · Document justificatif généré après encaissement
          </p>
        </div>

        <div className={styles.perforationBottom} aria-hidden="true" />
      </div>

      <div className={`${styles.actions} no-print`}>
        <Button onClick={() => window.print()}>
          <Printer size={16} strokeWidth={1.5} aria-hidden="true" />
          Imprimer le reçu (A5)
        </Button>
      </div>
    </div>
  );
};
