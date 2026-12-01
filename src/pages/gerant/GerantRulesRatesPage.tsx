import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { settingsService } from '../../api/settingsService';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  formatMinutesToTime,
  generateTimeGridOptions,
  ROOM_TYPE_LABELS,
} from '../../domain/formatters';
import type { RoomType, RoomTypeRate, Settings } from '../../types/domain';

const HOUR_OPTIONS = generateTimeGridOptions(360, 1380, 30);

export const GerantRulesRatesPage: React.FC = () => {
  const { showToast, showError } = useToast();
  const { refreshSession } = useAuth();
  const navigate = useNavigate();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingRules, setSavingRules] = useState(false);
  const [savingRates, setSavingRates] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [openingStart, setOpeningStart] = useState(480);
  const [openingEnd, setOpeningEnd] = useState(1200);
  const [maxDuration, setMaxDuration] = useState(240);
  const [buffer, setBuffer] = useState(30);
  const [rates, setRates] = useState<Record<RoomType, RoomTypeRate> | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await settingsService.getSettings();
      setSettings(data);
      setOpeningStart(data.openingStartMinutes);
      setOpeningEnd(data.openingEndMinutes);
      setMaxDuration(data.maxDurationMinutes);
      setBuffer(data.bufferMinutes);
      setRates(data.rates);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRules(true);
    try {
      const updated = await settingsService.updateRules({
        openingStartMinutes: openingStart,
        openingEndMinutes: openingEnd,
        maxDurationMinutes: maxDuration,
        bufferMinutes: buffer,
      });
      setSettings(updated);
      showToast('Règles de réservation mises à jour', 'success');
    } catch (err) {
      showError(err);
    } finally {
      setSavingRules(false);
    }
  };

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rates) return;
    setSavingRates(true);
    try {
      const updated = await settingsService.updateRates(rates);
      setSettings(updated);
      showToast('Tarifs enregistrés', 'success');
    } catch (err) {
      showError(err);
    } finally {
      setSavingRates(false);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await settingsService.resetDemoData();
      await refreshSession();
      showToast('Données de démonstration réinitialisées', 'success');
      navigate('/connexion');
    } catch (err) {
      showError(err);
    } finally {
      setResetting(false);
    }
  };

  if (loading || !settings || !rates) {
    return <LoadingState label="Chargement des règles et tarifs" rows={3} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Règles & Tarifs</h1>
          <p className="page-subtitle">
            Paramétrez les horaires, le temps de battement, la durée maximale et la grille tarifaire
          </p>
        </div>
      </div>

      <section className="card">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 500, marginBottom: 16 }}>
          Règles d&apos;utilisation
        </h2>
        <form
          onSubmit={handleSaveRules}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 14,
          }}
        >
          <FormField id="open-start" label="Heure d'ouverture">
            <select
              id="open-start"
              value={openingStart}
              onChange={(e) => setOpeningStart(Number(e.target.value))}
            >
              {HOUR_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {formatMinutesToTime(m)}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="open-end" label="Heure de fermeture">
            <select
              id="open-end"
              value={openingEnd}
              onChange={(e) => setOpeningEnd(Number(e.target.value))}
            >
              {HOUR_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {formatMinutesToTime(m)}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="max-dur"
            label="Durée maximale horaire (min)"
            hint="Multiple de 30 min (240 = 4 h)"
          >
            <input
              id="max-dur"
              type="number"
              step={30}
              min={30}
              max={720}
              value={maxDuration}
              onChange={(e) => setMaxDuration(Number(e.target.value))}
            />
          </FormField>

          <FormField
            id="buffer-min"
            label="Temps de battement (min)"
            hint="Entre deux réservations consécutives"
          >
            <input
              id="buffer-min"
              type="number"
              step={5}
              min={0}
              max={120}
              value={buffer}
              onChange={(e) => setBuffer(Number(e.target.value))}
            />
          </FormField>

          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" loading={savingRules}>
              Enregistrer les règles
            </Button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 500, marginBottom: 16 }}>
          Tarifs par type de salle
        </h2>
        <form onSubmit={handleSaveRates} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="table-wrap table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Type de salle</th>
                  <th>Tarif horaire (DT / h)</th>
                  <th>Tarif Journée complète (DT)</th>
                </tr>
              </thead>
              <tbody>
                {(Object.keys(ROOM_TYPE_LABELS) as RoomType[]).map((type) => (
                  <tr key={type}>
                    <td data-label="Type de salle">
                      <strong style={{ fontWeight: 500 }}>{ROOM_TYPE_LABELS[type]}</strong>
                    </td>
                    <td data-label="Tarif horaire">
                      <input
                        aria-label={`Tarif horaire ${ROOM_TYPE_LABELS[type]}`}
                        type="number"
                        step="0.5"
                        min="1"
                        value={rates[type].hourlyRate}
                        onChange={(e) =>
                          setRates({
                            ...rates,
                            [type]: {
                              ...rates[type],
                              hourlyRate: Number(e.target.value),
                            },
                          })
                        }
                        style={{
                          width: 120,
                          minHeight: 40,
                          padding: '6px 10px',
                          border: '1px solid var(--border-strong)',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--surface-elevated)',
                          color: 'var(--text)',
                        }}
                      />
                    </td>
                    <td data-label="Tarif journée">
                      <input
                        aria-label={`Tarif journée ${ROOM_TYPE_LABELS[type]}`}
                        type="number"
                        step="1"
                        min="1"
                        value={rates[type].dailyRate}
                        onChange={(e) =>
                          setRates({
                            ...rates,
                            [type]: {
                              ...rates[type],
                              dailyRate: Number(e.target.value),
                            },
                          })
                        }
                        style={{
                          width: 120,
                          minHeight: 40,
                          padding: '6px 10px',
                          border: '1px solid var(--border-strong)',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--surface-elevated)',
                          color: 'var(--text)',
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" loading={savingRates}>
              Enregistrer les tarifs
            </Button>
          </div>
        </form>
      </section>

      <section
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 500 }}>Données de démonstration</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Réinitialise les salles, comptes, réservations et reçus autour de la date du jour
          </p>
        </div>
        <Button variant="danger" loading={resetting} onClick={handleResetDemo}>
          Réinitialiser les données de démo
        </Button>
      </section>
    </div>
  );
};
