import React, { useCallback, useEffect, useState } from 'react';
import { paymentsService } from '../../api/paymentsService';
import { subscribeStorageChanges } from '../../api/storage';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingState } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { ReceiptPrintable } from '../../components/payment/ReceiptPrintable';
import { useToast } from '../../context/ToastContext';
import {
  formatCurrency,
  formatDateFr,
  formatMinutesToTime,
  PAYMENT_METHOD_LABELS,
} from '../../domain/formatters';
import type { Payment } from '../../types/domain';

export const ClientPaymentsPage: React.FC = () => {
  const { showError } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await paymentsService.listMyPayments();
      setPayments(data);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    void load();
    return subscribeStorageChanges(() => void load());
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Paiements & Reçus</h1>
          <p className="page-subtitle">
            Consultez vos règlements enregistrés et imprimez vos reçus officiels
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Chargement de vos paiements" rows={2} />
      ) : payments.length === 0 ? (
        <EmptyState
          title="Aucun paiement enregistré"
          description="Vos reçus apparaîtront ici après validation par l'Agent de paiement"
        />
      ) : (
        <div className="table-wrap table-responsive">
          <table>
            <thead>
              <tr>
                <th>N° Reçu</th>
                <th>Salle</th>
                <th>Réservation</th>
                <th>Méthode</th>
                <th>Montant</th>
                <th>Reçu</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td data-label="N° Reçu" className="mono" style={{ color: 'var(--accent)' }}>
                    {p.receiptNumber}
                  </td>
                  <td data-label="Salle">{p.roomNameSnapshot}</td>
                  <td data-label="Réservation" className="tabular">
                    {formatDateFr(p.reservationDate)} ({formatMinutesToTime(p.startMinutes)}–
                    {formatMinutesToTime(p.endMinutes)})
                  </td>
                  <td data-label="Méthode">
                    <Badge tone="neutral">{PAYMENT_METHOD_LABELS[p.method]}</Badge>
                  </td>
                  <td data-label="Montant" className="tabular">
                    <strong>{formatCurrency(p.amount)}</strong>
                  </td>
                  <td data-label="Reçu">
                    <Button size="sm" variant="secondary" onClick={() => setSelectedReceipt(p)}>
                      Voir le reçu
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        title={selectedReceipt ? `Reçu ${selectedReceipt.receiptNumber}` : 'Reçu'}
      >
        {selectedReceipt && <ReceiptPrintable payment={selectedReceipt} />}
      </Modal>
    </div>
  );
};
