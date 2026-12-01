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
  formatDateTimeFr,
  PAYMENT_METHOD_LABELS,
} from '../../domain/formatters';
import type { Payment, PaymentMethod } from '../../types/domain';

export const PaiementHistoryPage: React.FC = () => {
  const { showError } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | 'all'>('all');
  const [search, setSearch] = useState('');
  const [receipt, setReceipt] = useState<Payment | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await paymentsService.listAllPayments();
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

  const query = search.trim().toLowerCase();
  const filtered = payments.filter((p) => {
    if (methodFilter !== 'all' && p.method !== methodFilter) return false;
    if (
      query &&
      !p.receiptNumber.toLowerCase().includes(query) &&
      !p.userNameSnapshot.toLowerCase().includes(query) &&
      !p.roomNameSnapshot.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });

  const totalAmount = filtered.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Historique des paiements</h1>
          <p className="page-subtitle">
            Total affiché :{' '}
            <span className="tabular" style={{ color: 'var(--accent)', fontWeight: 500 }}>
              {formatCurrency(totalAmount)}
            </span>{' '}
            · {filtered.length} encaissement{filtered.length > 1 ? 's' : ''}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            aria-label="Rechercher par reçu, client ou salle"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Reçu, client ou salle..."
            style={{
              minHeight: 40,
              padding: '6px 12px',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              color: 'var(--text)',
            }}
          />
          <select
            aria-label="Filtrer par méthode"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as PaymentMethod | 'all')}
            style={{
              minHeight: 40,
              padding: '6px 12px',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              color: 'var(--text)',
            }}
          >
            <option value="all">Toutes les méthodes</option>
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Chargement de l'historique" rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState title="Aucun encaissement trouvé" />
      ) : (
        <div className="table-wrap table-responsive">
          <table>
            <thead>
              <tr>
                <th>N° Reçu</th>
                <th>Client</th>
                <th>Salle</th>
                <th>Réservation</th>
                <th>Encaissé le</th>
                <th>Méthode</th>
                <th>Montant</th>
                <th>Reçu</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td data-label="N° Reçu" className="mono" style={{ color: 'var(--accent)' }}>
                    {p.receiptNumber}
                  </td>
                  <td data-label="Client">{p.userNameSnapshot}</td>
                  <td data-label="Salle">{p.roomNameSnapshot}</td>
                  <td data-label="Réservation">{formatDateFr(p.reservationDate)}</td>
                  <td data-label="Encaissé le" style={{ color: 'var(--text-muted)' }}>
                    {formatDateTimeFr(p.paidAt)}
                  </td>
                  <td data-label="Méthode">
                    <Badge tone="neutral">{PAYMENT_METHOD_LABELS[p.method]}</Badge>
                  </td>
                  <td data-label="Montant" className="tabular">
                    <strong>{formatCurrency(p.amount)}</strong>
                  </td>
                  <td data-label="Reçu">
                    <Button size="sm" variant="secondary" onClick={() => setReceipt(p)}>
                      Imprimer
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        title={receipt ? `Reçu ${receipt.receiptNumber}` : 'Reçu'}
      >
        {receipt && <ReceiptPrintable payment={receipt} />}
      </Modal>
    </div>
  );
};
