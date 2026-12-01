import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Users } from 'lucide-react';
import { reservationsService } from '../../api/reservationsService';
import {
  formatCurrency,
  formatEquipmentLabel,
  formatMinutesToTime,
  generateTimeGridOptions,
  NATURE_LABELS,
  ROOM_TYPE_LABELS,
} from '../../domain/formatters';
import {
  calculateReservationPrice,
  checkCapacity,
  checkMaxDuration,
  checkTimeSlotBounds,
  isSoloNature,
} from '../../domain/rules';
import type { ReservationNature, Room, Settings } from '../../types/domain';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { ToggleSwitch } from '../common/Controls';
import { Drawer } from '../common/Drawer';
import { FormField } from '../common/FormField';
import { PriceBreakdownCard } from './PriceBreakdownCard';
import styles from './BookingDrawer.module.css';

interface BookingDrawerProps {
  open: boolean;
  onClose: () => void;
  room: Room | null;
  settings: Settings | null;
  initialDate: string;
  initialStart: number;
  initialEnd: number;
  initialFullDay: boolean;
  initialNature: ReservationNature;
  initialParticipants: number;
  onBooked: () => void;
  onError: (err: unknown) => void;
}

export const BookingDrawer: React.FC<BookingDrawerProps> = ({
  open,
  onClose,
  room,
  settings,
  initialDate,
  initialStart,
  initialEnd,
  initialFullDay,
  initialNature,
  initialParticipants,
  onBooked,
  onError,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [date, setDate] = useState(initialDate);
  const [startMinutes, setStartMinutes] = useState(initialStart);
  const [endMinutes, setEndMinutes] = useState(initialEnd);
  const [isFullDay, setIsFullDay] = useState(initialFullDay);
  const [participants, setParticipants] = useState(initialParticipants);
  const [slotAvailable, setSlotAvailable] = useState<boolean | null>(null);
  const [checkingSlot, setCheckingSlot] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setDate(initialDate);
    setStartMinutes(initialStart);
    setEndMinutes(initialEnd);
    setIsFullDay(initialFullDay);
    setParticipants(isSoloNature(initialNature) ? 1 : initialParticipants);
  }, [open, initialDate, initialStart, initialEnd, initialFullDay, initialNature, initialParticipants]);

  const effectiveStart =
    isFullDay && settings ? settings.openingStartMinutes : startMinutes;
  const effectiveEnd =
    isFullDay && settings ? settings.openingEndMinutes : endMinutes;
  const effectiveParticipants = isSoloNature(initialNature) ? 1 : participants;

  // Local rule checks + async live availability verification
  const boundsCheck = settings
    ? checkTimeSlotBounds(effectiveStart, effectiveEnd, isFullDay, settings)
    : { ok: false, message: '' };
  const durationCheck = settings
    ? checkMaxDuration(effectiveStart, effectiveEnd, isFullDay, settings.maxDurationMinutes)
    : { ok: false, message: '' };
  const capCheck = room
    ? checkCapacity(effectiveParticipants, room.capacity, initialNature)
    : { ok: false, message: '' };

  const localError = !boundsCheck.ok
    ? boundsCheck.message
    : !durationCheck.ok
      ? durationCheck.message
      : !capCheck.ok
        ? capCheck.message
        : null;

  useEffect(() => {
    if (!open || !room || !settings || step !== 2 || localError) {
      setSlotAvailable(localError ? false : null);
      return;
    }

    let cancelled = false;
    setCheckingSlot(true);
    void reservationsService
      .searchAvailableRooms({
        date,
        startMinutes: effectiveStart,
        endMinutes: effectiveEnd,
        isFullDay,
        participants: effectiveParticipants,
        nature: initialNature,
      })
      .then((list) => {
        if (cancelled) return;
        setSlotAvailable(list.some((item) => item.room.id === room.id));
      })
      .catch(() => {
        if (!cancelled) setSlotAvailable(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingSlot(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    room,
    settings,
    step,
    date,
    effectiveStart,
    effectiveEnd,
    isFullDay,
    effectiveParticipants,
    initialNature,
    localError,
  ]);

  if (!room || !settings) return null;

  const timeOptions = generateTimeGridOptions(
    settings.openingStartMinutes,
    settings.openingEndMinutes,
    30
  );

  const openSpan = Math.max(
    1,
    settings.openingEndMinutes - settings.openingStartMinutes
  );
  const leftPct = Math.max(
    0,
    Math.min(100, ((effectiveStart - settings.openingStartMinutes) / openSpan) * 100)
  );
  const widthPct = Math.max(
    0,
    Math.min(100 - leftPct, ((effectiveEnd - effectiveStart) / openSpan) * 100)
  );
  const bufPct = (settings.bufferMinutes / openSpan) * 100;
  const preBufLeft = Math.max(0, leftPct - bufPct);
  const preBufWidth = leftPct - preBufLeft;
  const postBufLeft = Math.min(100, leftPct + widthPct);
  const postBufWidth = Math.min(bufPct, 100 - postBufLeft);

  const price = calculateReservationPrice({
    startMinutes: effectiveStart,
    endMinutes: effectiveEnd,
    isFullDay,
    roomType: room.type,
    rates: settings.rates,
  });

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await reservationsService.createReservation({
        roomId: room.id,
        date,
        startMinutes: effectiveStart,
        endMinutes: effectiveEnd,
        isFullDay,
        nature: initialNature,
        participants: effectiveParticipants,
      });
      onBooked();
    } catch (err) {
      onError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Réserver — ${room.name}`}
      subtitle={NATURE_LABELS[initialNature]}
    >
      <div className={styles.wrap}>
        {/* Stepper */}
        <ol className={styles.stepper} aria-label="Étapes de réservation">
          <li className={`${styles.step} ${step >= 1 ? styles.stepActive : ''}`}>
            <span className="mono">01</span> Salle
          </li>
          <li className={`${styles.step} ${step >= 2 ? styles.stepActive : ''}`}>
            <span className="mono">02</span> Créneau
          </li>
          <li className={`${styles.step} ${step >= 3 ? styles.stepActive : ''}`}>
            <span className="mono">03</span> Confirmation
          </li>
        </ol>

        {step === 1 && (
          <div className={styles.panel}>
            <div className={styles.roomSummary}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Badge tone="accent">{ROOM_TYPE_LABELS[room.type]}</Badge>
                <span className={styles.capMeta}>
                  <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                  {room.capacity} place{room.capacity > 1 ? 's' : ''}
                </span>
              </div>
              <p className={styles.desc}>{room.description}</p>
              <div className={styles.chips}>
                {room.equipment.map((eq) => (
                  <Badge key={eq}>{formatEquipmentLabel(eq)}</Badge>
                ))}
              </div>
            </div>

            <div className={styles.rateBox}>
              <div>
                <span className={styles.rateLabel}>Tarif horaire</span>
                <strong className="tabular">{formatCurrency(settings.rates[room.type].hourlyRate)} / h</strong>
              </div>
              <div>
                <span className={styles.rateLabel}>Journée complète</span>
                <strong className="tabular">{formatCurrency(settings.rates[room.type].dailyRate)}</strong>
              </div>
            </div>

            <div className={styles.actions}>
              <Button variant="secondary" onClick={onClose}>
                Fermer
              </Button>
              <Button onClick={() => setStep(2)}>Choisir le créneau</Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className={styles.panel}>
            <FormField id="drawer-date" label="Date de réservation">
              <input
                id="drawer-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </FormField>

            <ToggleSwitch
              id="drawer-fullday"
              checked={isFullDay}
              onChange={setIsFullDay}
              label={`Journée complète (${formatMinutesToTime(settings.openingStartMinutes)}–${formatMinutesToTime(
                settings.openingEndMinutes
              )})`}
            />

            {!isFullDay && (
              <div className={styles.twoCols}>
                <FormField id="drawer-start" label="Début">
                  <select
                    id="drawer-start"
                    value={startMinutes}
                    onChange={(e) => setStartMinutes(Number(e.target.value))}
                  >
                    {timeOptions.slice(0, -1).map((m) => (
                      <option key={m} value={m}>
                        {formatMinutesToTime(m)}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="drawer-end" label="Fin">
                  <select
                    id="drawer-end"
                    value={endMinutes}
                    onChange={(e) => setEndMinutes(Number(e.target.value))}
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

            {!isSoloNature(initialNature) && (
              <FormField
                id="drawer-part"
                label={`Nombre de participants (max ${room.capacity})`}
              >
                <input
                  id="drawer-part"
                  type="number"
                  min={1}
                  max={room.capacity}
                  value={participants}
                  onChange={(e) =>
                    setParticipants(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
                  }
                />
              </FormField>
            )}

            {/* Horizontal Day Timeline with hatched buffer zones */}
            <div className={styles.timelineSection}>
              <div className={styles.timelineHeader}>
                <span>
                  Aperçu ·{' '}
                  <span className="mono" style={{ color: 'var(--accent)' }}>
                    {formatMinutesToTime(effectiveStart)}–{formatMinutesToTime(effectiveEnd)}
                  </span>
                </span>
                <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Battement : {settings.bufferMinutes} min
                </span>
              </div>
              <div className={styles.timelineAxis}>
                <span className="mono">{formatMinutesToTime(settings.openingStartMinutes)}</span>
                <span className="mono">
                  {formatMinutesToTime(
                    Math.round((settings.openingStartMinutes + settings.openingEndMinutes) / 2)
                  )}
                </span>
                <span className="mono">{formatMinutesToTime(settings.openingEndMinutes)}</span>
              </div>
              <div className={styles.timelineBar}>
                {!localError && preBufWidth > 0 && (
                  <div
                    className={styles.bufferZone}
                    style={{ left: `${preBufLeft}%`, width: `${preBufWidth}%` }}
                  />
                )}
                {!localError && widthPct > 0 && (
                  <div
                    className={`${styles.selectionBlock} ${
                      slotAvailable === false ? styles.selectionInvalid : ''
                    }`}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  >
                    {effectiveEnd - effectiveStart >= 180 && (
                      <span className="mono">
                        {formatMinutesToTime(effectiveStart)}–{formatMinutesToTime(effectiveEnd)}
                      </span>
                    )}
                  </div>
                )}
                {!localError && postBufWidth > 0 && (
                  <div
                    className={styles.bufferZone}
                    style={{ left: `${postBufLeft}%`, width: `${postBufWidth}%` }}
                  />
                )}
              </div>

              <div className={styles.validationStatus} role="status" aria-live="polite">
                {localError ? (
                  <span className={styles.errState}>
                    <AlertCircle size={15} strokeWidth={1.5} aria-hidden="true" />
                    {localError}
                  </span>
                ) : checkingSlot ? (
                  <span style={{ color: 'var(--text-muted)' }}>
                    Vérification de la disponibilité...
                  </span>
                ) : slotAvailable ? (
                  <span className={styles.okState}>
                    <Check size={15} strokeWidth={1.5} aria-hidden="true" />
                    Créneau libre avec temps de battement respecté
                  </span>
                ) : (
                  <span className={styles.errState}>
                    <AlertCircle size={15} strokeWidth={1.5} aria-hidden="true" />
                    Créneau indisponible (chevauchement ou temps de battement requis)
                  </span>
                )}
              </div>
            </div>

            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setStep(1)}>
                Retour
              </Button>
              <Button
                disabled={Boolean(localError) || checkingSlot || !slotAvailable}
                onClick={() => setStep(3)}
              >
                Continuer
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className={styles.panel}>
            <div className={styles.recapCard}>
              <div>
                <span>Salle</span>
                <strong>{room.name}</strong>
              </div>
              <div>
                <span>Date</span>
                <strong className="tabular">{date}</strong>
              </div>
              <div>
                <span>Créneau</span>
                <strong className="tabular">
                  {formatMinutesToTime(effectiveStart)}–{formatMinutesToTime(effectiveEnd)}
                  {isFullDay ? ' (Journée)' : ''}
                </strong>
              </div>
              <div>
                <span>Participants</span>
                <strong className="tabular">{effectiveParticipants}</strong>
              </div>
            </div>

            <PriceBreakdownCard price={price} />

            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setStep(2)}>
                Modifier le créneau
              </Button>
              <Button loading={submitting} onClick={handleConfirm}>
                Confirmer la réservation
              </Button>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
};
