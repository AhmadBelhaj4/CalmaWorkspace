import React, { useCallback, useEffect, useState } from 'react';
import { paymentsService } from '../../api/paymentsService';
import type { ReservationWithPayment } from '../../api/reservationsService';
import { subscribeStorageChanges } from '../../api/storage';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Drawer } from '../../components/common/Drawer';
import { EmptyState } from '../../components/common/EmptyState';
import { FormField } from '../../components/common/FormField';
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
import type { Payment, PaymentMethod, Reservation } from '../../types/domain';

export const PaiementQueuePage: React.FC = () => {
  const { showToast, showError } = useToast();
  const [items, setItems] = useState<ReservationWithPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid'>('all');

  const [payingTarget, setPayingTarget] = useState<Reservation | null>(null);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<PaymentMethod>('especes');
  const [submitting, setSubmitting] = useState(false);

  const [receipt, setReceipt] = useState<Payment | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await paymentsService.listReservationsForPayment();
      setItems(data);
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

  const openPayDrawer = (r: Reservation) => {
    setPayingTarget(r);
    setAmount(r.computedPrice);
    setMethod('especes');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingTarget) return;
    setSubmitting(true);
    try {
      const created = await paymentsService.recordPayment({
        reservationId: payingTarget.id,
        amount,
        method,
      });
      showToast(`Paiement enregistré (${created.receiptNumber})`, 'success');
      setPayingTarget(null);
      setReceipt(created);
      await load();
    } catch (err) {
      showError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = items.filter(({ payment }) => {
    if (statusFilter === 'unpaid') return !payment;
    if (statusFilter === 'paid') return Boolean(payment);
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Encaissements & Reçus</h1>
          <p className="page-subtitle">
            Enregistrez les règlements clients et éditez les reçus numérotés
          </p>
        </div>

        <select
          aria-label="Filtrer par statut de paiement"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unpaid' | 'paid')}
          style={{
            minHeight: 40,
            padding: '6px 12px',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-elevated)',
            color: 'var(--text)',
          }}
        >
          <option value="all">Toutes les réservations</option>
          <option value="unpaid">En attente de paiement</option>
          <option value="paid">Payées</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Chargement des réservations" rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState title="Aucune réservation correspondante" />
      ) : (
        <div className="table-wrap table-responsive">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Créneau</th>
                <th>Salle</th>
                <th>Client</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ reservation: r, payment }) => (
                <tr key={r.id}>
                  <td data-label="Date">{formatDateFr(r.date)}</td>
                  <td data-label="Créneau" className="tabular">
                    {formatMinutesToTime(r.startMinutes)}–{formatMinutesToTime(r.endMinutes)}
                  </td>
                  <td data-label="Salle">
                    <strong style={{ fontWeight: 500 }}>{r.roomNameSnapshot}</strong>
                  </td>
                  <td data-label="Client">{r.userNameSnapshot}</td>
                  <td data-label="Montant" className="tabular">
                    <strong style={{ color: 'var(--accent)', fontWeight: 500 }}>
                      {formatCurrency(r.computedPrice)}
                    </strong>
                  </td>
                  <td data-label="Statut">
                    <Badge tone={payment ? 'success' : 'warning'} withDot>
                      {payment ? payment.receiptNumber : 'En attente'}
                    </Badge>
                  </td>
                  <td data-label="Action">
                    {payment ? (
                      <Button size="sm" variant="secondary" onClick={() => setReceipt(payment)}>
                        Reçu
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => openPayDrawer(r)}>
                        Encaisser
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={Boolean(payingTarget)}
        onClose={() => setPayingTarget(null)}
        title="Enregistrer un paiement"
        subtitle={
          payingTarget
            ? `${payingTarget.userNameSnapshot} · ${payingTarget.roomNameSnapshot}`
            : undefined
        }
      >
        {payingTarget && (
          <form onSubmit={handleRecordPayment} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                padding: '12px 14px',
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.9rem',
                color: 'var(--text-muted)',
              }}
            >
              {formatDateFr(payingTarget.date)} ·{' '}
              {formatMinutesToTime(payingTarget.startMinutes)}–
              {formatMinutesToTime(payingTarget.endMinutes)}
            </div>

            <FormField id="pay-amount" label="Montant (DT)" required>
              <input
                id="pay-amount"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
              />
            </FormField>

            <FormField id="pay-method" label="Mode de paiement" required>
              <select
                id="pay-method"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              >
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABELS[m]}
                  </option>
                ))}
              </select>
            </FormField>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button type="button" variant="secondary" onClick={() => setPayingTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" loading={submitting}>
                Valider et émettre le reçu
              </Button>
            </div>
          </form>
        )}
      </Drawer>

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
