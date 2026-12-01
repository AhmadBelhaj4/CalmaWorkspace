import React, { useCallback, useEffect, useState } from 'react';
import {
  reservationsService,
  type ReservationWithPayment,
} from '../../api/reservationsService';
import { subscribeStorageChanges } from '../../api/storage';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import {
  formatCurrency,
  formatDateFr,
  formatMinutesToTime,
  NATURE_LABELS,
} from '../../domain/formatters';

export const GerantReservationsPage: React.FC = () => {
  const { showError } = useToast();
  const [items, setItems] = useState<ReservationWithPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'cancelled'>('all');
  const [dateFilter, setDateFilter] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await reservationsService.listAllReservations();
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

  const filtered = items.filter(({ reservation }) => {
    if (statusFilter !== 'all' && reservation.status !== statusFilter) return false;
    if (dateFilter && reservation.date !== dateFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Toutes les réservations</h1>
          <p className="page-subtitle">
            Supervision de l&apos;ensemble des réservations du centre
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            aria-label="Filtrer par date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{
              minHeight: 40,
              padding: '6px 10px',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              color: 'var(--text)',
            }}
          />
          <select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'active' | 'cancelled')
            }
            style={{
              minHeight: 40,
              padding: '6px 10px',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              color: 'var(--text)',
            }}
          >
            <option value="all">Tous les statuts</option>
            <option value="active">Actives</option>
            <option value="cancelled">Annulées</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Chargement des réservations" rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Aucune réservation trouvée"
          description="Ajustez vos filtres pour afficher d'autres créneaux"
        />
      ) : (
        <div className="table-wrap table-responsive">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Créneau</th>
                <th>Salle</th>
                <th>Client</th>
                <th>Nature</th>
                <th>Pers.</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Paiement</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ reservation: r, payment }) => (
                <tr key={r.id}>
                  <td data-label="Date">{formatDateFr(r.date)}</td>
                  <td data-label="Créneau" className="tabular">
                    {formatMinutesToTime(r.startMinutes)}–{formatMinutesToTime(r.endMinutes)}
                    {r.isFullDay ? ' (Journée)' : ''}
                  </td>
                  <td data-label="Salle">
                    <strong style={{ fontWeight: 500 }}>{r.roomNameSnapshot}</strong>
                  </td>
                  <td data-label="Client">{r.userNameSnapshot}</td>
                  <td data-label="Nature">{NATURE_LABELS[r.nature]}</td>
                  <td data-label="Pers." className="tabular">{r.participants}</td>
                  <td data-label="Montant" className="tabular">{formatCurrency(r.computedPrice)}</td>
                  <td data-label="Statut">
                    <Badge tone={r.status === 'active' ? 'accent' : 'danger'} withDot>
                      {r.status === 'active' ? 'Active' : 'Annulée'}
                    </Badge>
                  </td>
                  <td data-label="Paiement">
                    <Badge tone={payment ? 'success' : 'warning'} withDot>
                      {payment ? 'Payée' : 'En attente'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
