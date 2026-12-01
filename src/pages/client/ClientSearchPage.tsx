import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users } from 'lucide-react';
import { reservationsService } from '../../api/reservationsService';
import { roomsService } from '../../api/roomsService';
import { settingsService } from '../../api/settingsService';
import { subscribeStorageChanges } from '../../api/storage';
import { BookingDrawer } from '../../components/booking/BookingDrawer';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ChipToggle, ToggleSwitch } from '../../components/common/Controls';
import { EmptyState } from '../../components/common/EmptyState';
import { FormField } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';
import {
  EQUIPMENT_LABELS,
  formatCurrency,
  formatDuration,
  formatEquipmentLabel,
  formatMinutesToTime,
  generateTimeGridOptions,
  NATURE_LABELS,
  ROOM_TYPE_LABELS,
  toLocalDateString,
} from '../../domain/formatters';
import {
  ALLOWED_ROOM_TYPES_BY_NATURE,
  calculateReservationPrice,
  checkCapacity,
  isRoomTypeAllowedForNature,
  isSoloNature,
} from '../../domain/rules';
import type {
  PriceBreakdown,
  ReservationNature,
  Room,
  RoomType,
  Settings,
} from '../../types/domain';

const EQUIPMENT_KEYS = Object.keys(EQUIPMENT_LABELS);

export const ClientSearchPage: React.FC = () => {
  const { showToast, showError } = useToast();
  const navigate = useNavigate();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [date, setDate] = useState(toLocalDateString());
  const [startMinutes, setStartMinutes] = useState(540);
  const [endMinutes, setEndMinutes] = useState(660);
  const [isFullDay, setIsFullDay] = useState(false);
  const [nature, setNature] = useState<ReservationNature>('revision_personnelle');
  const [participants, setParticipants] = useState(1);
  const [typeFilter, setTypeFilter] = useState<RoomType | 'all'>('all');
  const [requiredEquipment, setRequiredEquipment] = useState<string[]>([]);

  const [availableIds, setAvailableIds] = useState<Set<string>>(new Set());
  const [priceMap, setPriceMap] = useState<Map<string, PriceBreakdown>>(new Map());
  const [searching, setSearching] = useState(true);
  const [detailRoom, setDetailRoom] = useState<Room | null>(null);
  const [drawerRoom, setDrawerRoom] = useState<Room | null>(null);

  const searchSeqRef = useRef(0);

  const runSearch = useCallback(async () => {
    const seq = ++searchSeqRef.current;
    setSearching(true);
    try {
      const [s, roomsList] = await Promise.all([
        settingsService.getSettings(),
        roomsService.listRooms(),
      ]);
      if (seq !== searchSeqRef.current) return;
      setSettings(s);
      setAllRooms(roomsList);

      const effectiveStart = isFullDay ? s.openingStartMinutes : startMinutes;
      const effectiveEnd = isFullDay ? s.openingEndMinutes : endMinutes;
      const effectiveParticipants = isSoloNature(nature) ? 1 : participants;

      const found = await reservationsService.searchAvailableRooms({
        date,
        startMinutes: effectiveStart,
        endMinutes: effectiveEnd,
        isFullDay,
        participants: effectiveParticipants,
        nature,
        typeFilter,
        requiredEquipment,
      });
      if (seq !== searchSeqRef.current) return;

      setAvailableIds(new Set(found.map((item) => item.room.id)));
      const nextPrices = new Map<string, PriceBreakdown>();
      for (const item of found) {
        nextPrices.set(item.room.id, item.price);
      }
      setPriceMap(nextPrices);
    } catch (err) {
      if (seq === searchSeqRef.current) {
        showError(err);
      }
    } finally {
      if (seq === searchSeqRef.current) {
        setSearching(false);
      }
    }
  }, [
    date,
    startMinutes,
    endMinutes,
    isFullDay,
    nature,
    participants,
    typeFilter,
    requiredEquipment,
    showError,
  ]);

  useEffect(() => {
    void runSearch();
    return subscribeStorageChanges(() => void runSearch());
  }, [runSearch]);

  const handleStartChange = (nextStart: number) => {
    setStartMinutes(nextStart);
    const maxEnd = settings?.openingEndMinutes ?? 1200;
    if (nextStart >= endMinutes) {
      setEndMinutes(Math.min(maxEnd, nextStart + 60));
    }
  };

  const handleNatureChange = (next: ReservationNature) => {
    setNature(next);
    setTypeFilter('all');
    if (isSoloNature(next)) {
      setParticipants(1);
    } else if (participants < 2) {
      setParticipants(2);
    }
  };

  const toggleEquipFilter = (key: string) => {
    setRequiredEquipment((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const timeOptions = settings
    ? generateTimeGridOptions(settings.openingStartMinutes, settings.openingEndMinutes, 30)
    : generateTimeGridOptions(480, 1200, 30);

  const allowedTypes = ALLOWED_ROOM_TYPES_BY_NATURE[nature];
  const effectiveParticipants = isSoloNature(nature) ? 1 : participants;

  const candidateRooms = allRooms.filter((room) => {
    if (!isRoomTypeAllowedForNature(nature, room.type)) return false;
    if (typeFilter !== 'all' && room.type !== typeFilter) return false;
    if (!checkCapacity(effectiveParticipants, room.capacity, nature).ok) return false;
    if (
      requiredEquipment.length > 0 &&
      !requiredEquipment.every((eq) => room.equipment.includes(eq))
    ) {
      return false;
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Disponibilités</h1>
          <p className="page-subtitle">
            {settings
              ? `Ouvert de ${formatMinutesToTime(settings.openingStartMinutes)} à ${formatMinutesToTime(
                  settings.openingEndMinutes
                )} · Temps de battement ${settings.bufferMinutes} min · Max horaire ${formatDuration(
                  settings.maxDurationMinutes
                )}`
              : 'Sélectionnez une date, un créneau et la nature de votre séance'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 12,
          }}
        >
          <FormField id="search-date" label="Date">
            <input
              id="search-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </FormField>

          <FormField id="search-nature" label="Nature de la séance">
            <select
              id="search-nature"
              value={nature}
              onChange={(e) => handleNatureChange(e.target.value as ReservationNature)}
            >
              {(Object.keys(NATURE_LABELS) as ReservationNature[]).map((n) => (
                <option key={n} value={n}>
                  {NATURE_LABELS[n]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="search-participants" label="Participants">
            <input
              id="search-participants"
              type="number"
              min={1}
              max={50}
              disabled={isSoloNature(nature)}
              value={effectiveParticipants}
              onChange={(e) => setParticipants(Math.max(1, Number(e.target.value) || 1))}
            />
          </FormField>

          <FormField id="search-type-filter" label="Type de salle">
            <select
              id="search-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as RoomType | 'all')}
            >
              <option value="all">Tous les types</option>
              {allowedTypes.map((t) => (
                <option key={t} value={t}>
                  {ROOM_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14 }}>
          <ToggleSwitch
            id="search-fullday"
            checked={isFullDay}
            onChange={setIsFullDay}
            label="Journée complète"
          />

          {!isFullDay && (
            <>
              <div style={{ minWidth: 130 }}>
                <FormField id="search-start" label="Début">
                  <select
                    id="search-start"
                    value={startMinutes}
                    onChange={(e) => handleStartChange(Number(e.target.value))}
                  >
                    {timeOptions.slice(0, -1).map((m) => (
                      <option key={m} value={m}>
                        {formatMinutesToTime(m)}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
              <div style={{ minWidth: 130 }}>
                <FormField id="search-end" label="Fin">
                  <select
                    id="search-end"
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
            </>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            borderTop: '1px solid var(--border)',
            paddingTop: 14,
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginRight: 4 }}>
            Équipements :
          </span>
          {EQUIPMENT_KEYS.map((key) => (
            <ChipToggle
              key={key}
              selected={requiredEquipment.includes(key)}
              onToggle={() => toggleEquipFilter(key)}
            >
              {EQUIPMENT_LABELS[key]}
            </ChipToggle>
          ))}
        </div>
      </section>

      {searching ? (
        <LoadingState label="Recherche des disponibilités" rows={3} />
      ) : candidateRooms.length === 0 ? (
        <EmptyState
          title="Aucune salle compatible"
          description="Ajustez le nombre de participants ou retirez certains équipements pour élargir la recherche."
          action={
            requiredEquipment.length > 0 ? (
              <Button variant="secondary" onClick={() => setRequiredEquipment([])}>
                Réinitialiser les équipements
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid-cards">
          {candidateRooms.map((room) => {
            const isFree = availableIds.has(room.id);
            const fallbackPrice =
              settings &&
              calculateReservationPrice({
                startMinutes: isFullDay ? settings.openingStartMinutes : startMinutes,
                endMinutes: isFullDay ? settings.openingEndMinutes : endMinutes,
                isFullDay,
                roomType: room.type,
                rates: settings.rates,
              });
            const price = priceMap.get(room.id) ?? fallbackPrice;

            return (
              <article
                key={room.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  opacity: isFree ? 1 : 0.82,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <h2 style={{ fontSize: '1.12rem', fontWeight: 500 }}>{room.name}</h2>
                    <p
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '0.85rem',
                        color: 'var(--text-muted)',
                        marginTop: 4,
                      }}
                    >
                      <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                      {room.capacity} place{room.capacity > 1 ? 's' : ''} ·{' '}
                      {ROOM_TYPE_LABELS[room.type]}
                    </p>
                  </div>
                  <Badge tone={isFree ? 'success' : 'danger'} withDot>
                    {isFree ? 'Libre' : 'Occupée'}
                  </Badge>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {room.equipment.map((eq) => (
                    <Badge key={eq} tone="neutral">
                      {formatEquipmentLabel(eq)}
                    </Badge>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 12,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ whiteSpace: 'nowrap' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>
                      {isFree ? 'Prix estimé' : 'À partir de'}
                    </span>
                    <strong
                      className="tabular"
                      style={{ fontSize: '1.15rem', fontWeight: 500, color: 'var(--accent)' }}
                    >
                      {price
                        ? formatCurrency(price.finalPrice)
                        : settings
                          ? `${formatCurrency(settings.rates[room.type].hourlyRate)} / h`
                          : '—'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Button variant="ghost" size="sm" onClick={() => setDetailRoom(room)}>
                      Détails
                    </Button>
                    <Button
                      size="sm"
                      variant={isFree ? 'primary' : 'secondary'}
                      onClick={() => setDrawerRoom(room)}
                    >
                      {isFree ? 'Réserver' : 'Autre créneau'}
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(detailRoom)}
        onClose={() => setDetailRoom(null)}
        title={detailRoom ? detailRoom.name : 'Détails'}
      >
        {detailRoom && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Badge tone="accent">{ROOM_TYPE_LABELS[detailRoom.type]}</Badge>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                Capacité : {detailRoom.capacity} place{detailRoom.capacity > 1 ? 's' : ''}
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)' }}>
              {detailRoom.description || 'Aucune description complémentaire'}
            </p>
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: 8 }}>
                Équipements inclus
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {detailRoom.equipment.map((eq) => (
                  <Badge key={eq}>{formatEquipmentLabel(eq)}</Badge>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <BookingDrawer
        open={Boolean(drawerRoom)}
        onClose={() => setDrawerRoom(null)}
        room={drawerRoom}
        settings={settings}
        initialDate={date}
        initialStart={settings && isFullDay ? settings.openingStartMinutes : startMinutes}
        initialEnd={settings && isFullDay ? settings.openingEndMinutes : endMinutes}
        initialFullDay={isFullDay}
        initialNature={nature}
        initialParticipants={effectiveParticipants}
        onBooked={() => {
          showToast(`Réservation confirmée pour ${drawerRoom?.name ?? 'la salle'}`, 'success');
          setDrawerRoom(null);
          navigate('/client/reservations');
        }}
        onError={(err) => showError(err)}
      />
    </div>
  );
};
