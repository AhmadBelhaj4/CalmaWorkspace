import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  reservationsService,
  type ReservationWithPayment,
} from '../../api/reservationsService';
import { settingsService } from '../../api/settingsService';
import { subscribeStorageChanges } from '../../api/storage';
import { PriceBreakdownCard } from '../../components/booking/PriceBreakdownCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ToggleSwitch } from '../../components/common/Controls';
import { EmptyState } from '../../components/common/EmptyState';
import { FormField } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';
import {
  formatCurrency,
  formatDateFr,
  formatMinutesToTime,
  generateTimeGridOptions,
  getCurrentLocalMinutes,
  NATURE_LABELS,
  toLocalDateString,
} from '../../domain/formatters';
import {
  calculateReservationPrice,
  isReservationInFuture,
  isSoloNature,
} from '../../domain/rules';
import type { Reservation, ReservationNature, Settings } from '../../types/domain';

export const ClientReservationsPage: React.FC = () => {
  const { showToast, showError } = useToast();
  const [items, setItems] = useState<ReservationWithPayment[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [editing, setEditing] = useState<Reservation | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStart, setEditStart] = useState(540);
  const [editEnd, setEditEnd] = useState(660);
  const [editFullDay, setEditFullDay] = useState(false);
  const [editNature, setEditNature] = useState<ReservationNature>('revision_personnelle');
  const [editParticipants, setEditParticipants] = useState(1);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [data, s] = await Promise.all([
        reservationsService.listMyReservations(),
        settingsService.getSettings(),
      ]);
      setItems(data);
      setSettings(s);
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

  const openEdit = (r: Reservation) => {
    setEditing(r);
    setEditDate(r.date);
    setEditStart(r.startMinutes);
    setEditEnd(r.endMinutes);
    setEditFullDay(r.isFullDay);
    setEditNature(r.nature);
    setEditParticipants(r.participants);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await reservationsService.updateReservation(editing.id, {
        date: editDate,
        startMinutes: editStart,
        endMinutes: editEnd,
        isFullDay: editFullDay,
        nature: editNature,
        participants: isSoloNature(editNature) ? 1 : editParticipants,
      });
      showToast('Réservation mise à jour', 'success');
      setEditing(null);
      await load();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (r: Reservation) => {
    setCancellingId(r.id);
    try {
      await reservationsService.cancelReservation(r.id);
      showToast('Réservation annulée', 'info');
      await load();
    } catch (err) {
      showError(err);
    } finally {
      setCancellingId(null);
    }
  };

  const nowDate = toLocalDateString();
  const nowMinutes = getCurrentLocalMinutes();
  const timeOptions = settings
    ? generateTimeGridOptions(settings.openingStartMinutes, settings.openingEndMinutes, 30)
    : [];

  const livePrice =
    editing && settings
      ? calculateReservationPrice({
          startMinutes: editFullDay ? settings.openingStartMinutes : editStart,
          endMinutes: editFullDay ? settings.openingEndMinutes : editEnd,
          isFullDay: editFullDay,
          roomType: editing.roomTypeSnapshot,
          rates: settings.rates,
        })
      : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mes réservations</h1>
          <p className="page-subtitle">
            Suivez vos créneaux à venir et adaptez vos réservations non payées
          </p>
        </div>
        <Link to="/client/rechercher">
          <Button>Nouvelle réservation</Button>
        </Link>
      </div>

      {loading ? (
        <LoadingState label="Chargement de vos réservations" rows={3} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Aucune réservation enregistrée"
          description="Recherchez une salle disponible pour planifier votre prochaine séance"
          action={
            <Link to="/client/rechercher">
              <Button>Rechercher une salle</Button>
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map(({ reservation: r, payment }) => {
            const isFuture = isReservationInFuture(r, nowDate, nowMinutes);
            const canAct = r.status === 'active' && isFuture;
            return (
              <article
                key={r.id}
                className="card"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '1.05rem', fontWeight: 500 }}>
                      {r.roomNameSnapshot}
                    </strong>
                    <Badge tone={r.status === 'active' ? 'accent' : 'danger'} withDot>
                      {r.status === 'active' ? 'Active' : 'Annulée'}
                    </Badge>
                    <Badge tone={payment ? 'success' : 'warning'} withDot>
                      {payment ? 'Payée' : 'Non payée'}
                    </Badge>
                  </div>
                  <div className="tabular" style={{ fontSize: '0.9rem', color: 'var(--text)' }}>
                    {formatDateFr(r.date)} · {formatMinutesToTime(r.startMinutes)}–
                    {formatMinutesToTime(r.endMinutes)}
                    {r.isFullDay ? ' (Journée complète)' : ''}
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    {NATURE_LABELS[r.nature]} · {r.participants} participant
                    {r.participants > 1 ? 's' : ''} ·{' '}
                    <span className="tabular" style={{ color: 'var(--accent)', fontWeight: 500 }}>
                      {formatCurrency(r.computedPrice)}
                    </span>
                  </div>
                </div>

                {canAct && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={Boolean(payment)}
                      onClick={() => openEdit(r)}
                    >
                      Modifier
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={cancellingId === r.id}
                      onClick={() => handleCancel(r)}
                    >
                      Annuler
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Modifier — ${editing.roomNameSnapshot}` : 'Modifier'}
      >
        {editing && settings && (
          <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <FormField id="edit-date" label="Date" required>
              <input
                id="edit-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </FormField>

            <ToggleSwitch
              id="edit-fullday"
              checked={editFullDay}
              onChange={setEditFullDay}
              label="Journée complète"
            />

            {!editFullDay && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <FormField id="edit-start" label="Début">
                  <select
                    id="edit-start"
                    value={editStart}
                    onChange={(e) => setEditStart(Number(e.target.value))}
                  >
                    {timeOptions.slice(0, -1).map((m) => (
                      <option key={m} value={m}>
                        {formatMinutesToTime(m)}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField id="edit-end" label="Fin">
                  <select
                    id="edit-end"
                    value={editEnd}
                    onChange={(e) => setEditEnd(Number(e.target.value))}
                  >
                    {timeOptions.slice(1).map((m) => (
                      <option key={m} value={m}>
                        {formatMinutesToTime(m)}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
            )}

            {!isSoloNature(editNature) && (
              <FormField id="edit-part" label="Participants">
                <input
                  id="edit-part"
                  type="number"
                  min={1}
                  max={50}
                  value={editParticipants}
                  onChange={(e) => setEditParticipants(Math.max(1, Number(e.target.value) || 1))}
                />
              </FormField>
            )}

            {livePrice && <PriceBreakdownCard price={livePrice} />}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                Fermer
              </Button>
              <Button type="submit" loading={saving}>
                Enregistrer
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
