import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Compass,
  CreditCard,
  DoorOpen,
  History,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  RotateCcw,
  Search,
  SlidersHorizontal,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { settingsService } from '../../api/settingsService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLE_LABELS, toLocalDateString, formatDateFr } from '../../domain/formatters';
import type { UserRole } from '../../types/domain';
import { Badge } from '../common/Badge';
import { BrandMark } from '../common/BrandMark';
import { Button } from '../common/Button';
import { CommandPalette } from './CommandPalette';
import styles from './AppShell.module.css';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}

const ICON_SIZE = 18;
const ICON_STROKE = 1.5;

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  client: [
    {
      to: '/client/rechercher',
      label: 'Disponibilités',
      shortLabel: 'Salles',
      icon: <Compass size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/client/reservations',
      label: 'Mes réservations',
      shortLabel: 'Séances',
      icon: <CalendarDays size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/client/paiements',
      label: 'Paiements & Reçus',
      shortLabel: 'Reçus',
      icon: <Receipt size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/client/profil',
      label: 'Mon profil',
      shortLabel: 'Profil',
      icon: <UserIcon size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
  ],
  gerant: [
    {
      to: '/gerant/occupation',
      label: 'Occupation',
      shortLabel: 'Occupation',
      icon: <BarChart3 size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/gerant/salles',
      label: 'Salles',
      shortLabel: 'Salles',
      icon: <DoorOpen size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/gerant/regles-tarifs',
      label: 'Règles & Tarifs',
      shortLabel: 'Tarifs',
      icon: <SlidersHorizontal size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/gerant/comptes',
      label: 'Comptes',
      shortLabel: 'Comptes',
      icon: <Users size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/gerant/reservations',
      label: 'Réservations',
      shortLabel: 'Planning',
      icon: <CalendarDays size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
  ],
  agent_suivi: [
    {
      to: '/suivi/planning',
      label: 'Planning du jour',
      shortLabel: 'Planning',
      icon: <CalendarClock size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
  ],
  agent_paiement: [
    {
      to: '/paiement/encaissements',
      label: 'Encaissements',
      shortLabel: 'Encaisser',
      icon: <CreditCard size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
    {
      to: '/paiement/historique',
      label: 'Historique & Reçus',
      shortLabel: 'Historique',
      icon: <History size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
    },
  ],
};

export const AppShell: React.FC = () => {
  const { user, logout, refreshSession } = useAuth();
  const { showToast, showError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!user) return null;

  const navItems = NAV_BY_ROLE[user.role];
  const currentItem = navItems.find((item) => location.pathname.startsWith(item.to));
  const todayLabel = formatDateFr(toLocalDateString());

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/connexion');
    } catch (err) {
      showError(err);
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

  return (
    <div className={styles.layout}>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''} no-print`}
        aria-label="Menu latéral"
      >
        <div className={styles.sidebarTop}>
          <NavLink to="/" className={styles.brandLink} aria-label="Accueil Calma">
            <BrandMark showWordmark={!collapsed} />
          </NavLink>
          <button
            type="button"
            className={styles.collapseBtn}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Déplier la barre latérale' : 'Replier la barre latérale'}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} strokeWidth={1.5} />
            ) : (
              <PanelLeftClose size={17} strokeWidth={1.5} />
            )}
          </button>
        </div>

        <nav className={styles.sideNav} aria-label="Navigation principale">
          {!collapsed && <div className={styles.navSectionLabel}>Espace {ROLE_LABELS[user.role]}</div>}
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `${styles.sideLink} ${isActive ? styles.sideLinkActive : ''}`
              }
            >
              <span className={styles.iconBox} aria-hidden="true">
                {item.icon}
              </span>
              {!collapsed && <span className={styles.linkLabel}>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarBottom}>
          <button
            type="button"
            className={styles.sideAction}
            onClick={handleResetDemo}
            disabled={resetting}
            title="Réinitialiser les données de démo"
          >
            <span className={styles.iconBox} aria-hidden="true">
              <RotateCcw size={16} strokeWidth={1.5} />
            </span>
            {!collapsed && (
              <span className={styles.linkLabel}>
                {resetting ? 'Réinitialisation...' : 'Réinitialiser démo'}
              </span>
            )}
          </button>
          <button
            type="button"
            className={styles.sideAction}
            onClick={handleLogout}
            title="Déconnexion"
          >
            <span className={styles.iconBox} aria-hidden="true">
              <LogOut size={16} strokeWidth={1.5} />
            </span>
            {!collapsed && <span className={styles.linkLabel}>Déconnexion</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className={styles.contentWrap}>
        <header className={`${styles.topBar} no-print`}>
          <div className={styles.topLeft}>
            <div className={styles.mobileLogo}>
              <BrandMark size={22} />
            </div>
            <nav className={styles.breadcrumbs} aria-label="Fil d'Ariane">
              <span className={styles.crumbMuted}>{ROLE_LABELS[user.role]}</span>
              <ChevronRight size={14} strokeWidth={1.5} className={styles.crumbSep} />
              <span className={styles.crumbCurrent}>
                {currentItem?.label ?? 'Espace'}
              </span>
            </nav>
          </div>

          <div className={styles.topRight}>
            <span className={`${styles.dateChip} mono`}>{todayLabel}</span>

            <button
              type="button"
              className={styles.cmdBtn}
              onClick={() => setPaletteOpen(true)}
              aria-label="Ouvrir la recherche rapide (Ctrl+K)"
            >
              <Search size={15} strokeWidth={1.5} aria-hidden="true" />
              <span className={styles.cmdLabel}>Rechercher</span>
              <kbd className={styles.kbd}>Ctrl K</kbd>
            </button>

            <div className={styles.userPill}>
              <span className={styles.userName}>{user.fullName}</span>
              <Badge tone="accent">{ROLE_LABELS[user.role]}</Badge>
            </div>

            <div className={styles.mobileLogout}>
              <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Déconnexion">
                <LogOut size={16} strokeWidth={1.5} />
              </Button>
            </div>
          </div>
        </header>

        <main className={styles.main}>
          <Outlet />
        </main>

        <footer className={`${styles.footer} no-print`}>
          <span>Prototype académique – ISIMS, Méthodes agiles</span>
          <button
            type="button"
            className={styles.footerResetBtn}
            onClick={handleResetDemo}
            disabled={resetting}
          >
            Réinitialiser les données de démo
          </button>
        </footer>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className={`${styles.bottomNav} no-print`} aria-label="Navigation mobile">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `${styles.bottomTab} ${isActive ? styles.bottomTabActive : ''}`
            }
          >
            <span aria-hidden="true">{item.icon}</span>
            <span>{item.shortLabel}</span>
          </NavLink>
        ))}
      </nav>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        role={user.role}
      />
    </div>
  );
};
