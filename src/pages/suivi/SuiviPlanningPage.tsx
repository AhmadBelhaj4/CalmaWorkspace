import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Users } from 'lucide-react';
import { reservationsService } from '../../api/reservationsService';
import { subscribeStorageChanges } from '../../api/storage';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import {
  formatDateFr,
  formatMinutesToTime,
  getCurrentLocalMinutes,
  NATURE_LABELS,
  toLocalDateString,
} from '../../domain/formatters';
import type { ScheduleItem } from '../../types/domain';

function getSessionState(
  itemDate: string,
  startMinutes: number,
  endMinutes: number,
  today: string,
  nowMinutes: number
): { label: string; tone: 'accent' | 'success' | 'neutral' } {
  if (itemDate < today || (itemDate === today && endMinutes <= nowMinutes)) {
    return { label: 'Terminé', tone: 'neutral' };
  }
  if (itemDate === today && startMinutes <= nowMinutes && nowMinutes < endMinutes) {
    return { label: 'En cours', tone: 'accent' };
  }
  return { label: 'À venir', tone: 'success' };
}

export const SuiviPlanningPage: React.FC = () => {
  const { showError } = useToast();
  const today = toLocalDateString();
  const [date, setDate] = useState(today);
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reservationsService.listDaySchedule(date);
      setItems(data);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [date, showError]);

  useEffect(() => {
    void load();
    return subscribeStorageChanges(() => void load());
  }, [load]);

  const nowMinutes = getCurrentLocalMinutes();
  const isToday = date === today;

  // Group items by starting hour
  const hourGroups = new Map<number, ScheduleItem[]>();
  for (const item of items) {
    const hr = Math.floor(item.reservation.startMinutes / 60);
    const list = hourGroups.get(hr) ?? [];
    list.push(item);
    hourGroups.set(hr, list);
  }
  const sortedHours = Array.from(hourGroups.keys()).sort((a, b) => a - b);
  const currentHour = Math.floor(nowMinutes / 60);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Planning du jour</h1>
          <p className="page-subtitle">
            {formatDateFr(date)} — Accueil et préparation des salles, trié par heure de début
          </p>
        </div>

        <label style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Date{' '}
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{
              marginLeft: 8,
              minHeight: 40,
              padding: '6px 10px',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              color: 'var(--text)',
            }}
          />
        </label>
      </div>

      {loading ? (
        <LoadingState label="Chargement du planning" rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Aucune réservation pour cette date"
          description="Sélectionnez une autre date pour consulter l'accueil du jour"
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {sortedHours.map((hr) => {
            const group = hourGroups.get(hr) ?? [];
            const showNowLine = isToday && hr === currentHour;

            return (
              <section
                key={hr}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '84px 1fr',
                  gap: 16,
                  alignItems: 'start',
                }}
              >
                <div
                  style={{
                    paddingTop: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.95rem', color: showNowLine ? 'var(--accent)' : 'var(--text-muted)' }}>
                    {String(hr).padStart(2, '0')}:00
                  </span>
                  {showNowLine && (
                    <span
                      className="mono"
                      style={{
                        fontSize: '0.72rem',
                        color: 'var(--accent)',
                        borderLeft: '2px solid var(--accent)',
                        paddingLeft: 6,
                      }}
                    >
                      Maintenant
                    </span>
                  )}
                </div>

                <div
                  style={{
                    borderLeft: showNowLine
                      ? '2px solid var(--accent)'
                      : '1px solid var(--border-strong)',
                    paddingLeft: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  {group.map(({ reservation: r, room, client, payment }) => {
                    const statusInfo = getSessionState(
                      r.date,
                      r.startMinutes,
                      r.endMinutes,
                      today,
                      nowMinutes
                    );
                    return (
                      <article
                        key={r.id}
                        className="card"
                        style={{
                          padding: '16px 18px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                            <span
                              className="mono"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: '0.9rem',
                                color: 'var(--text)',
                              }}
                            >
                              <Clock size={14} strokeWidth={1.5} aria-hidden="true" />
                              {formatMinutesToTime(r.startMinutes)}–{formatMinutesToTime(r.endMinutes)}
                            </span>
                            <strong style={{ fontWeight: 500 }}>
                              {room?.name ?? r.roomNameSnapshot}
                            </strong>
                            <Badge tone={statusInfo.tone} withDot>
                              {statusInfo.label}
                            </Badge>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                            <span>Client : {client?.fullName ?? r.userNameSnapshot}</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Users size={14} strokeWidth={1.5} aria-hidden="true" />
                              {r.participants} participant{r.participants > 1 ? 's' : ''}
                            </span>
                            <span>{NATURE_LABELS[r.nature]}</span>
                          </div>
                        </div>

                        <Badge tone={payment ? 'success' : 'warning'} withDot>
                          {payment ? 'Payée' : 'En attente'}
                        </Badge>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
