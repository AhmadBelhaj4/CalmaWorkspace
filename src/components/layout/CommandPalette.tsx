import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, DoorOpen, Search } from 'lucide-react';
import { roomsService } from '../../api/roomsService';
import { ROOM_TYPE_LABELS } from '../../domain/formatters';
import type { Room, UserRole } from '../../types/domain';
import styles from './CommandPalette.module.css';

export interface PaletteRoute {
  to: string;
  label: string;
  section: string;
}

const ROUTES_BY_ROLE: Record<UserRole, PaletteRoute[]> = {
  client: [
    { to: '/client/rechercher', label: 'Disponibilités & Réservation', section: 'Navigation' },
    { to: '/client/reservations', label: 'Mes réservations', section: 'Navigation' },
    { to: '/client/paiements', label: 'Paiements & Reçus', section: 'Navigation' },
    { to: '/client/profil', label: 'Mon profil', section: 'Navigation' },
  ],
  gerant: [
    { to: '/gerant/occupation', label: 'Occupation des salles', section: 'Navigation' },
    { to: '/gerant/salles', label: 'Configuration des salles', section: 'Navigation' },
    { to: '/gerant/regles-tarifs', label: 'Règles & Tarifs', section: 'Navigation' },
    { to: '/gerant/comptes', label: 'Comptes utilisateurs', section: 'Navigation' },
    { to: '/gerant/reservations', label: 'Toutes les réservations', section: 'Navigation' },
  ],
  agent_suivi: [
    { to: '/suivi/planning', label: 'Planning du jour', section: 'Navigation' },
  ],
  agent_paiement: [
    { to: '/paiement/encaissements', label: 'Encaissements', section: 'Navigation' },
    { to: '/paiement/historique', label: 'Historique & Reçus', section: 'Navigation' },
  ],
};

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
  role: UserRole;
}> = ({ open, onClose, role }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [rooms, setRooms] = useState<Room[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    void roomsService.listRooms().then(setRooms).catch(() => undefined);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const routes = ROUTES_BY_ROLE[role].filter((r) =>
    r.label.toLowerCase().includes(q)
  );
  const matchedRooms = rooms.filter(
    (rm) =>
      rm.name.toLowerCase().includes(q) ||
      ROOM_TYPE_LABELS[rm.type].toLowerCase().includes(q)
  );

  const go = (to: string) => {
    navigate(to);
    onClose();
  };

  return (
    <div
      className={`${styles.backdrop} no-print`}
      role="dialog"
      aria-modal="true"
      aria-label="Palette de commandes"
      onClick={onClose}
    >
      <div className={styles.box} onClick={(e) => e.stopPropagation()}>
        <div className={styles.searchRow}>
          <Search size={18} strokeWidth={1.5} className={styles.searchIcon} aria-hidden="true" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Aller à un écran ou chercher une salle..."
            aria-label="Rechercher un écran ou une salle"
            className={styles.input}
          />
          <kbd className={styles.kbd}>Esc</kbd>
        </div>

        <div className={styles.results}>
          {routes.length > 0 && (
            <div className={styles.group}>
              <div className={styles.groupTitle}>Écrans</div>
              {routes.map((rt) => (
                <button
                  key={rt.to}
                  type="button"
                  className={styles.item}
                  onClick={() => go(rt.to)}
                >
                  <span>{rt.label}</span>
                  <ArrowRight size={15} strokeWidth={1.5} className={styles.muted} />
                </button>
              ))}
            </div>
          )}

          {matchedRooms.length > 0 && (
            <div className={styles.group}>
              <div className={styles.groupTitle}>Salles ({matchedRooms.length})</div>
              {matchedRooms.slice(0, 6).map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  className={styles.item}
                  onClick={() =>
                    go(role === 'gerant' ? '/gerant/salles' : '/client/rechercher')
                  }
                >
                  <span className={styles.roomRow}>
                    <DoorOpen size={15} strokeWidth={1.5} className={styles.muted} />
                    <span>{rm.name}</span>
                    <span className={styles.meta}>
                      {ROOM_TYPE_LABELS[rm.type]} · {rm.capacity} pl.
                    </span>
                  </span>
                  <ArrowRight size={15} strokeWidth={1.5} className={styles.muted} />
                </button>
              ))}
            </div>
          )}

          {routes.length === 0 && matchedRooms.length === 0 && (
            <p className={styles.empty}>Aucun résultat pour « {query} »</p>
          )}
        </div>
      </div>
    </div>
  );
};
