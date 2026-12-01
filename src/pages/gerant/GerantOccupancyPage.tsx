import React, { useCallback, useEffect, useState } from 'react';
import { analyticsService } from '../../api/analyticsService';
import {
  reservationsService,
  type ReservationWithPayment,
} from '../../api/reservationsService';
import { subscribeStorageChanges } from '../../api/storage';
import { LoadingState } from '../../components/common/LoadingState';
import { useCountUp } from '../../components/common/MotionHooks';
import { useToast } from '../../context/ToastContext';
import {
  addDaysToDateString,
  formatDuration,
  ROOM_TYPE_LABELS,
  toLocalDateString,
} from '../../domain/formatters';
import type { OccupancyReport } from '../../types/domain';
import styles from './GerantOccupancyPage.module.css';

export const GerantOccupancyPage: React.FC = () => {
  const { showError } = useToast();
  const today = toLocalDateString();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDaysToDateString(today, 6));
  const [report, setReport] = useState<OccupancyReport | null>(null);
  const [allReservations, setAllReservations] = useState<ReservationWithPayment[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, resList] = await Promise.all([
        analyticsService.getOccupancyReport(startDate, endDate),
        reservationsService.listAllReservations(),
      ]);
      setReport(data);
      setAllReservations(resList);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, showError]);

  useEffect(() => {
    void load();
    return subscribeStorageChanges(() => void load());
  }, [load]);

  const animatedOverall = useCountUp(report?.overallRate ?? 0, 380);
  const weekDays = Array.from({ length: 7 }, (_, i) =>
    addDaysToDateString(startDate, i)
  );

  const maxRate = report
    ? Math.max(...report.rooms.map((r) => r.occupancyRate), 0)
    : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Taux d&apos;occupation</h1>
          <p className="page-subtitle">
            Analyse de l&apos;utilisation des salles sur la période sélectionnée
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <label style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            Du{' '}
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{
                marginLeft: 6,
                minHeight: 40,
                padding: '6px 10px',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-elevated)',
                color: 'var(--text)',
              }}
            />
          </label>
          <label style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            Au{' '}
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{
                marginLeft: 6,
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
      </div>

      {loading || !report ? (
        <LoadingState label="Calcul de l'occupation" rows={3} />
      ) : (
        <>
          <div className={styles.statsRow}>
            <div className="card">
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Occupation globale ({report.dayCount} jour{report.dayCount > 1 ? 's' : ''})
              </p>
              <p
                className="tabular"
                style={{ fontSize: '2rem', fontWeight: 500, color: 'var(--accent)', marginTop: 6 }}
              >
                {animatedOverall.toFixed(1)} %
              </p>
            </div>

            <div className="card">
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Temps réservé
              </p>
              <p className="tabular" style={{ fontSize: '2rem', fontWeight: 500, marginTop: 6 }}>
                {formatDuration(report.totalBookedMinutes)}
              </p>
            </div>

            <div className="card">
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Capacité ouverte totale
              </p>
              <p className="tabular" style={{ fontSize: '2rem', fontWeight: 500, marginTop: 6 }}>
                {formatDuration(report.totalAvailableMinutes)}
              </p>
            </div>
          </div>

          <div className={styles.chartsRow}>
            <section className="card">
              <h2 style={{ fontSize: '1.1rem', fontWeight: 500, marginBottom: 16 }}>
                Occupation par salle (%)
              </h2>
              <div style={{ width: '100%', overflowX: 'auto' }}>
                <svg
                  viewBox={`0 0 658 ${Math.max(220, report.rooms.length * 42 + 30)}`}
                  style={{ width: '100%', minWidth: 420, height: 'auto' }}
                  role="img"
                  aria-label="Graphique du taux d'occupation par salle"
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const x = 160 + (tick / 100) * 430;
                    return (
                      <g key={tick}>
                        <line
                          x1={x}
                          y1={10}
                          x2={x}
                          y2={report.rooms.length * 42}
                          stroke="rgba(236, 231, 219, 0.08)"
                          strokeWidth="1"
                        />
                        <text
                          x={x}
                          y={report.rooms.length * 42 + 18}
                          textAnchor="middle"
                          fill="#A7B4AE"
                          fontSize="11"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {report.rooms.map((rm, idx) => {
                    const y = idx * 42 + 12;
                    const barW = Math.max(2, (rm.occupancyRate / 100) * 430);
                    const isPeak = maxRate > 0 && rm.occupancyRate === maxRate;
                    return (
                      <g key={rm.roomId}>
                        <text
                          x={0}
                          y={y + 16}
                          fill="#ECE7DB"
                          fontSize="12.5"
                          fontFamily="Instrument Sans, sans-serif"
                        >
                          {rm.roomName}
                        </text>
                        <rect
                          x={160}
                          y={y + 4}
                          width={430}
                          height={18}
                          rx={4}
                          fill="#15211E"
                        />
                        <rect
                          x={160}
                          y={y + 4}
                          width={barW}
                          height={18}
                          rx={4}
                          fill={isPeak ? '#E9B872' : '#4E6B62'}
                        />
                        <text
                          x={600}
                          y={y + 17}
                          fill={isPeak ? '#E9B872' : '#A7B4AE'}
                          fontSize="11.5"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {rm.occupancyRate.toFixed(1)}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </section>

            <section className="card">
              <h2 style={{ fontSize: '1.1rem', fontWeight: 500, marginBottom: 14 }}>
                Détail horaire
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {report.rooms.map((rm) => (
                  <div
                    key={rm.roomId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border)',
                      fontSize: '0.88rem',
                    }}
                  >
                    <div>
                      <div>{rm.roomName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {ROOM_TYPE_LABELS[rm.roomType]}
                      </div>
                    </div>
                    <span className="mono" style={{ color: 'var(--text-muted)' }}>
                      {formatDuration(rm.bookedMinutes)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="card">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 500, marginBottom: 16 }}>
              Carte hebdomadaire d&apos;occupation (7 jours à partir du début)
            </h2>
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <svg
                viewBox={`0 0 680 ${Math.max(180, report.rooms.length * 32 + 44)}`}
                style={{ width: '100%', minWidth: 480, height: 'auto' }}
                role="img"
                aria-label="Carte thermique hebdomadaire par salle"
              >
                {weekDays.map((dayStr, dIdx) => {
                  const [y, m, d] = dayStr.split('-').map(Number);
                  const shortDay = new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
                    weekday: 'short',
                    day: '2-digit',
                  });
                  return (
                    <text
                      key={dayStr}
                      x={170 + dIdx * 70 + 30}
                      y={18}
                      textAnchor="middle"
                      fill="#A7B4AE"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {shortDay}
                    </text>
                  );
                })}

                {report.rooms.map((rm, rIdx) => {
                  const y = 32 + rIdx * 32;
                  return (
                    <g key={rm.roomId}>
                      <text
                        x={0}
                        y={y + 17}
                        fill="#ECE7DB"
                        fontSize="12"
                        fontFamily="Instrument Sans, sans-serif"
                      >
                        {rm.roomName}
                      </text>
                      {weekDays.map((dayStr, dIdx) => {
                        const mins = allReservations
                          .filter(
                            ({ reservation: res }) =>
                              res.status === 'active' &&
                              res.roomId === rm.roomId &&
                              res.date === dayStr
                          )
                          .reduce((s, { reservation: res }) => s + (res.endMinutes - res.startMinutes), 0);

                        const ratio = Math.min(1, mins / 720);
                        const fill =
                          ratio === 0
                            ? '#15211E'
                            : ratio < 0.25
                              ? '#27403A'
                              : ratio < 0.55
                                ? '#3B6357'
                                : '#E9B872';

                        return (
                          <g key={dayStr}>
                            <rect
                              x={170 + dIdx * 70}
                              y={y + 2}
                              width={60}
                              height={22}
                              rx={5}
                              fill={fill}
                              stroke="rgba(236, 231, 219, 0.08)"
                            />
                            <text
                              x={170 + dIdx * 70 + 30}
                              y={y + 17}
                              textAnchor="middle"
                              fill={ratio >= 0.55 ? '#0D1412' : '#A7B4AE'}
                              fontSize="10.5"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {mins > 0 ? formatDuration(mins) : '—'}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
