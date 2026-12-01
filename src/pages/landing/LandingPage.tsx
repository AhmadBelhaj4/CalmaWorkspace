import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock, Menu, ShieldCheck, Users, X } from 'lucide-react';
import { roomsService } from '../../api/roomsService';
import { ensureSeeded } from '../../api/seed';
import { settingsService } from '../../api/settingsService';
import { Accordion, type AccordionItem } from '../../components/common/Accordion';
import { BrandMark } from '../../components/common/BrandMark';
import { Button } from '../../components/common/Button';
import { SegmentedControl } from '../../components/common/Controls';
import { useRevealOnScroll } from '../../components/common/MotionHooks';
import { Tabs, type TabOption } from '../../components/common/Tabs';
import { RoomIllustration } from '../../components/landing/RoomIllustrations';
import { getHomePathForRole, useAuth } from '../../context/AuthContext';
import {
  formatCurrency,
  formatDuration,
  formatEquipmentLabel,
  formatMinutesToTime,
  NATURE_LABELS,
  ROOM_TYPE_LABELS,
} from '../../domain/formatters';
import { calculateReservationPrice } from '../../domain/rules';
import type { ReservationNature, Room, RoomType, Settings } from '../../types/domain';
import styles from './LandingPage.module.css';

type RoleTabId = 'client' | 'gerant' | 'agent_suivi' | 'agent_paiement';

const ROLE_TABS: TabOption<RoleTabId>[] = [
  { id: 'client', label: 'Client' },
  { id: 'gerant', label: 'Gérant' },
  { id: 'agent_suivi', label: 'Agent de suivi' },
  { id: 'agent_paiement', label: 'Agent de paiement' },
];

const ROLE_DETAILS: Record<
  RoleTabId,
  { title: string; summary: string; points: string[] }
> = {
  client: {
    title: 'Trouver la bonne salle sans hésitation',
    summary:
      'Recherchez selon la date, le créneau, la nature de votre séance et le nombre de personnes. Le prix calculé apparaît avant la confirmation.',
    points: [
      'Filtrage immédiat par type de salle et équipements requis',
      'Frise horaire affichant les réservations existantes et les zones de battement',
      'Modification ou annulation libre tant que la séance reste non payée',
    ],
  },
  gerant: {
    title: 'Configurer les règles et piloter l’occupation',
    summary:
      'Centralisez la capacité des salles, les horaires d’ouverture, le temps de battement et les tarifs horaires ou journaliers.',
    points: [
      'Ajout, modification et suppression protégée des salles',
      'Création des comptes agents et activation ou blocage des comptes clients',
      'Taux d’occupation par salle et carte hebdomadaire sur période choisie',
    ],
  },
  agent_suivi: {
    title: 'Préparer les salles à partir du planning du jour',
    summary:
      'Consultez toutes les réservations de la date triées par heure de début, avec un repère en direct sur la tranche horaire en cours.',
    points: [
      'Vue chronologique groupée par heure avec statut à venir, en cours ou terminé',
      'Nombre de participants, nature de la séance et état du règlement visibles d’un coup d’œil',
      'Changement de date instantané pour anticiper la journée du lendemain',
    ],
  },
  agent_paiement: {
    title: 'Encaisser et remettre un reçu officiel',
    summary:
      'Enregistrez le paiement en espèces, par carte ou par virement et éditez un reçu numéroté prêt pour l’impression A5.',
    points: [
      'File des réservations en attente ou déjà réglées',
      'Numérotation séquentielle REC-YYYY-NNNN garantie',
      'Historique complet filtrable par méthode, client, salle ou numéro de reçu',
    ],
  },
};

const FAQ_ITEMS: AccordionItem[] = [
  {
    id: 'faq-1',
    question: 'Pourquoi un temps de battement est-il imposé entre deux réservations ?',
    answer:
      'Ce délai (30 minutes par défaut, paramétrable par le Gérant) permet de libérer la salle, aérer l’espace et vérifier les équipements avant le groupe suivant.',
  },
  {
    id: 'faq-2',
    question: 'Comment fonctionne le plafonnement entre tarif horaire et Journée complète ?',
    answer:
      'Si le total calculé à l’heure dépasse le tarif journalier du type de salle, le système applique automatiquement le tarif le plus avantageux : min(heures × tarif horaire, tarif journée).',
  },
  {
    id: 'faq-3',
    question: 'Puis-je modifier ou annuler une réservation après avoir payé ?',
    answer:
      'Tant qu’une réservation future n’est pas payée, vous pouvez la modifier ou l’annuler librement depuis votre espace. Une fois le règlement enregistré, toute demande passe par l’Agent de paiement.',
  },
  {
    id: 'faq-4',
    question: 'Quelles salles sont proposées pour une réunion ou une révision seule ?',
    answer:
      'Les révisions et tâches personnelles orientent vers des cabines individuelles, les réunions de travail vers les salles de réunion ou multi-personnes, et les formations de groupe vers les salles de formation.',
  },
];

const WORK_MODES: Array<{
  nature: ReservationNature;
  subtitle: string;
  target: string;
}> = [
  {
    nature: 'revision_personnelle',
    subtitle: 'Cabine acoustique calme pour préparer un examen ou lire sans interruption.',
    target: 'Salle individuelle · 1 place',
  },
  {
    nature: 'reunion_travail',
    subtitle: 'Écran de présentation, tableau blanc et visioconférence pour avancer en équipe.',
    target: 'Réunion ou multi-personnes',
  },
  {
    nature: 'formation_groupe',
    subtitle: 'Espaces modulables jusqu’à 20 personnes pour ateliers et sessions encadrées.',
    target: 'Salle de formation',
  },
  {
    nature: 'tache_personnelle',
    subtitle: 'Poste individuel équipé de prises et d’un éclairage mesuré pour travailler au calme.',
    target: 'Salle individuelle · 1 place',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Hero live product preview controls
  const [heroRoomIdx, setHeroRoomIdx] = useState(0);
  const [heroDurationMode, setHeroDurationMode] = useState<'2h' | '4h' | 'day'>('2h');

  // Role showcase tab
  const [activeRole, setActiveRole] = useState<RoleTabId>('client');

  const revealHero = useRevealOnScroll<HTMLElement>(0);
  const revealModes = useRevealOnScroll<HTMLElement>(60);
  const revealRules = useRevealOnScroll<HTMLElement>(60);
  const revealRates = useRevealOnScroll<HTMLElement>(60);

  useEffect(() => {
    void (async () => {
      await ensureSeeded();
      const [rList, s] = await Promise.all([
        roomsService.listRooms(),
        settingsService.getSettings(),
      ]);
      setRooms(rList);
      setSettings(s);
    })();
  }, []);

  const previewRooms = rooms.filter((r) =>
    ['room-1', 'room-4', 'room-5', 'room-7'].includes(r.id)
  );
  const activeHeroRoom = previewRooms[heroRoomIdx] ?? rooms[0] ?? null;

  const heroStart = 540; // 09:00
  const heroEnd =
    heroDurationMode === '2h'
      ? 660
      : heroDurationMode === '4h'
        ? 780
        : (settings?.openingEndMinutes ?? 1200);
  const heroEffectiveStart =
    heroDurationMode === 'day' ? (settings?.openingStartMinutes ?? 480) : heroStart;

  const heroPrice =
    activeHeroRoom && settings
      ? calculateReservationPrice({
          startMinutes: heroEffectiveStart,
          endMinutes: heroEnd,
          isFullDay: heroDurationMode === 'day',
          roomType: activeHeroRoom.type,
          rates: settings.rates,
        })
      : null;

  const primaryCtaPath = user ? getHomePathForRole(user.role) : '/inscription';

  return (
    <div className={styles.page}>
      {/* Sticky Navigation */}
      <header className={styles.navBar}>
        <div className={styles.navInner}>
          <Link to="/" className={styles.logoLink} aria-label="Calma WorkSpace">
            <BrandMark />
          </Link>

          <nav className={styles.navLinks} aria-label="Navigation du site">
            <a href="#espaces" className={styles.navLink}>
              Espaces
            </a>
            <a href="#regles" className={styles.navLink}>
              Règles
            </a>
            <a href="#tarifs" className={styles.navLink}>
              Tarifs
            </a>
            <a href="#equipe" className={styles.navLink}>
              Rôles
            </a>
            <a href="#faq" className={styles.navLink}>
              Questions
            </a>
          </nav>

          <div className={styles.navActions}>
            {user ? (
              <Link to={getHomePathForRole(user.role)}>
                <Button size="sm">Mon espace</Button>
              </Link>
            ) : (
              <>
                <Link to="/connexion" className={styles.loginTextLink}>
                  Connexion
                </Link>
                <Link to="/inscription">
                  <Button size="sm">Réserver</Button>
                </Link>
              </>
            )}
            <button
              type="button"
              className={styles.mobileMenuBtn}
              aria-label={mobileNavOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((o) => !o)}
            >
              {mobileNavOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav className={styles.mobileDrawer} aria-label="Navigation mobile">
            <a href="#espaces" onClick={() => setMobileNavOpen(false)}>
              Espaces
            </a>
            <a href="#regles" onClick={() => setMobileNavOpen(false)}>
              Règles
            </a>
            <a href="#tarifs" onClick={() => setMobileNavOpen(false)}>
              Tarifs
            </a>
            <a href="#equipe" onClick={() => setMobileNavOpen(false)}>
              Rôles
            </a>
            <a href="#faq" onClick={() => setMobileNavOpen(false)}>
              Questions
            </a>
            <Link to="/connexion" onClick={() => setMobileNavOpen(false)}>
              Connexion
            </Link>
          </nav>
        )}
      </header>

      <main>
        {/* Hero */}
        <section
          ref={revealHero.ref}
          style={revealHero.style}
          className={`${styles.hero} reveal ${revealHero.visible ? 'is-visible' : ''}`}
        >
          <div className={styles.heroTop}>
            <p className={`${styles.heroMeta} mono`}>
              {rooms.length || 8} salles configurées ·{' '}
              {settings
                ? `${formatMinutesToTime(settings.openingStartMinutes)}–${formatMinutesToTime(
                    settings.openingEndMinutes
                  )}`
                : '08:00–20:00'}{' '}
              · {settings ? `${settings.bufferMinutes} min` : '30 min'} de battement
            </p>
            <h1 className={`${styles.heroTitle} display-title`}>
              Un espace où l&apos;on peut enfin <span className="accent-word">respirer</span>
            </h1>
            <p className={styles.heroSub}>
              Réservez une cabine silencieuse ou une salle de réunion au créneau exact qui vous convient, avec tarif calculé avant confirmation et zéro chevauchement.
            </p>
            <div className={styles.heroCtas}>
              <Link to={primaryCtaPath}>
                <Button size="lg">
                  {user ? 'Accéder à mon espace' : 'Réserver une salle'}
                </Button>
              </Link>
              <a href="#tarifs">
                <Button variant="secondary" size="lg">
                  Voir les tarifs
                </Button>
              </a>
            </div>
          </div>

          {/* Live Coded Product Panel */}
          <div className={styles.heroPanel} aria-label="Aperçu interactif de réservation">
            <div className={styles.panelHeader}>
              <div>
                <span className={`${styles.panelTag} mono`}>Simulation en direct</span>
                <h2 className={styles.panelTitle}>
                  {activeHeroRoom ? activeHeroRoom.name : 'Cabine Jasmin'}
                </h2>
              </div>
              <div className={styles.roomSwitcher} role="group" aria-label="Choisir une salle">
                {previewRooms.map((rm, idx) => (
                  <button
                    key={rm.id}
                    type="button"
                    aria-pressed={heroRoomIdx === idx}
                    onClick={() => setHeroRoomIdx(idx)}
                    className={`${styles.roomSwitchBtn} ${
                      heroRoomIdx === idx ? styles.roomSwitchActive : ''
                    }`}
                  >
                    {rm.name.replace('Cabine ', '').replace('Salle ', '').replace('Atelier ', '')}
                  </button>
                ))}
              </div>
            </div>

            {activeHeroRoom && (
              <div className={styles.panelBody}>
                <div className={styles.panelFacts}>
                  <span>
                    <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                    {activeHeroRoom.capacity} place{activeHeroRoom.capacity > 1 ? 's' : ''}
                  </span>
                  <span>
                    <Clock size={15} strokeWidth={1.5} aria-hidden="true" />
                    {ROOM_TYPE_LABELS[activeHeroRoom.type]}
                  </span>
                  <span className={styles.equipInline}>
                    {activeHeroRoom.equipment.slice(0, 3).map(formatEquipmentLabel).join(' · ')}
                  </span>
                </div>

                {/* Live Day Timeline Strip */}
                <div className={styles.timelineBox}>
                  <div className={styles.timelineLabels}>
                    <span className="mono">08:00</span>
                    <span className="mono">12:00</span>
                    <span className="mono">16:00</span>
                    <span className="mono">20:00</span>
                  </div>
                  <div className={styles.timelineTrack}>
                    {heroDurationMode !== 'day' ? (
                      <>
                        <div
                          className={styles.slotActive}
                          style={{ left: '8.3%', width: heroDurationMode === '2h' ? '16.6%' : '33.3%' }}
                        >
                          <span className="mono">
                            {formatMinutesToTime(heroEffectiveStart)}–{formatMinutesToTime(heroEnd)}
                          </span>
                        </div>
                        <div
                          className={styles.slotBuffer}
                          style={{ left: heroDurationMode === '2h' ? '24.9%' : '41.6%', width: '4.2%' }}
                          title="Temps de battement de 30 min"
                        />
                        <div className={styles.slotOccupied} style={{ left: '58.3%', width: '16.6%' }}>
                          <span className="mono">15:00–17:00</span>
                        </div>
                      </>
                    ) : (
                      <div className={styles.slotActive} style={{ left: '0%', width: '100%' }}>
                        <span className="mono">Journée complète · 08:00–20:00</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className={styles.panelFooter}>
                  <SegmentedControl
                    ariaLabel="Durée de simulation"
                    value={heroDurationMode}
                    onChange={setHeroDurationMode}
                    options={[
                      { value: '2h', label: '2 h' },
                      { value: '4h', label: '4 h' },
                      { value: 'day', label: 'Journée' },
                    ]}
                  />

                  {heroPrice && (
                    <div className={styles.priceOut}>
                      <span className={styles.priceCaption}>
                        {heroPrice.appliedMode === 'journee'
                          ? 'Forfait journée'
                          : heroPrice.appliedMode === 'plafond_journee'
                            ? 'Plafonné au tarif journée'
                            : `${heroPrice.hours} h × ${formatCurrency(heroPrice.hourlyRate)}`}
                      </span>
                      <strong className={`${styles.priceValue} tabular`}>
                        {formatCurrency(heroPrice.finalPrice)}
                      </strong>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4 Ways of Working */}
        <section
          id="espaces"
          ref={revealModes.ref}
          style={revealModes.style}
          className={`${styles.section} reveal ${revealModes.visible ? 'is-visible' : ''}`}
        >
          <div className={styles.sectionHead}>
            <h2 className={`${styles.sectionTitle} display-title`}>
              Quatre façons de <span className="accent-word">travailler</span>
            </h2>
            <p className={styles.sectionSub}>
              Chaque nature de réservation propose uniquement les types de salles adaptés à votre besoin.
            </p>
          </div>

          <div className={styles.modesGrid}>
            {WORK_MODES.map((mode, idx) => (
              <article
                key={mode.nature}
                className={`${styles.modeCard} ${idx === 0 || idx === 3 ? styles.modeWide : ''}`}
              >
                <div className={styles.modeIllus}>
                  <RoomIllustration nature={mode.nature} />
                </div>
                <div className={styles.modeCopy}>
                  <span className={`${styles.modeTarget} mono`}>{mode.target}</span>
                  <h3 className={styles.modeTitle}>{NATURE_LABELS[mode.nature]}</h3>
                  <p className={styles.modeDesc}>{mode.subtitle}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Zero conflict, zero surprise */}
        <section
          id="regles"
          ref={revealRules.ref}
          style={revealRules.style}
          className={`${styles.section} reveal ${revealRules.visible ? 'is-visible' : ''}`}
        >
          <div className={styles.sectionHead}>
            <h2 className={`${styles.sectionTitle} display-title`}>
              Zéro conflit, zéro <span className="accent-word">surprise</span>
            </h2>
            <p className={styles.sectionSub}>
              Toutes les règles métier sont vérifiées à chaque recherche et revalidées au moment de l&apos;enregistrement.
            </p>
          </div>

          <div className={styles.rulesList}>
            <div className={styles.ruleRow}>
              <div className={styles.ruleText}>
                <span className="mono" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
                  Règle 01 · Chevauchement
                </span>
                <h3>Aucune double réservation possible</h3>
                <p>
                  Deux séances sur une même salle ne peuvent jamais se croiser. Tout créneau déjà occupé est bloqué et signalé clairement avant confirmation.
                </p>
              </div>
              <div className={styles.ruleDiagram} aria-hidden="true">
                <div className={styles.diagTrack}>
                  <div className={styles.diagOccupied} style={{ left: '12%', width: '36%' }}>
                    <span className="mono">09:00–11:00</span>
                  </div>
                  <div className={styles.diagBlocked} style={{ left: '36%', width: '28%' }}>
                    <span className="mono">Refusé</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.ruleRow}>
              <div className={styles.ruleText}>
                <span className="mono" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
                  Règle 02 · Capacité
                </span>
                <h3>La jauge de chaque salle est respectée</h3>
                <p>
                  En indiquant le nombre de participants dès la recherche, seules les salles pouvant accueillir votre groupe en toute sécurité apparaissent.
                </p>
              </div>
              <div className={styles.ruleDiagram} aria-hidden="true">
                <div className={styles.capRow}>
                  <span className="mono">5 personnes</span>
                  <ArrowRight size={15} strokeWidth={1.5} />
                  <span className={styles.capChip}>Salle 6 places · Acceptée</span>
                </div>
              </div>
            </div>

            <div className={styles.ruleRow}>
              <div className={styles.ruleText}>
                <span className="mono" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
                  Règle 03 · Temps de battement
                </span>
                <h3>Un battement entre chaque passage</h3>
                <p>
                  Un intervalle configurable ({settings ? `${settings.bufferMinutes} min` : '30 min'}) sépare deux réservations consécutives pour libérer et préparer la salle.
                </p>
              </div>
              <div className={styles.ruleDiagram} aria-hidden="true">
                <div className={styles.diagTrack}>
                  <div className={styles.diagOccupied} style={{ left: '8%', width: '32%' }}>
                    <span className="mono">09:00–11:00</span>
                  </div>
                  <div className={styles.diagBuffer} style={{ left: '40%', width: '12%' }}>
                    <span className="mono">30m</span>
                  </div>
                  <div className={styles.diagOk} style={{ left: '52%', width: '36%' }}>
                    <span className="mono">11:30–13:30</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — 3 steps */}
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={`${styles.sectionTitle} display-title`}>
              Comment ça <span className="accent-word">marche</span>
            </h2>
          </div>

          <ol className={styles.stepsStrip}>
            <li className={styles.stepItem}>
              <span className={`${styles.stepNum} mono`}>01</span>
              <h3>Choisir votre créneau</h3>
              <p>
                Indiquez la date, les horaires par tranches de 30 minutes (ou la Journée complète) et la nature de la séance.
              </p>
            </li>
            <li className={styles.stepItem}>
              <span className={`${styles.stepNum} mono`}>02</span>
              <h3>Vérifier le tarif calculé</h3>
              <p>
                Le prix exact s&apos;affiche avec le détail horaire ou le plafond journalier avant toute confirmation.
              </p>
            </li>
            <li className={styles.stepItem}>
              <span className={`${styles.stepNum} mono`}>03</span>
              <h3>Régler sur place avec reçu</h3>
              <p>
                L&apos;Agent de suivi prépare votre salle et l&apos;Agent de paiement émet votre reçu numéroté.
              </p>
            </li>
          </ol>
        </section>

        {/* Dynamic Pricing */}
        <section
          id="tarifs"
          ref={revealRates.ref}
          style={revealRates.style}
          className={`${styles.section} reveal ${revealRates.visible ? 'is-visible' : ''}`}
        >
          <div className={styles.sectionHead}>
            <h2 className={`${styles.sectionTitle} display-title`}>
              Des tarifs <span className="accent-word">transparents</span>
            </h2>
            <p className={styles.sectionSub}>
              Grille configurée par le Gérant. Pour toute durée horaire, la facturation applique automatiquement{' '}
              <span className="mono">min(heures × tarif horaire, tarif journée)</span>.
            </p>
          </div>

          {settings && (
            <div className={styles.ratesWrap}>
              <div className="table-wrap table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Type de salle</th>
                      <th>Tarif horaire</th>
                      <th>Exemple 3 heures</th>
                      <th>Plafond Journée complète</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.keys(ROOM_TYPE_LABELS) as RoomType[]).map((type) => {
                      const r = settings.rates[type];
                      const threeH = calculateReservationPrice({
                        startMinutes: 540,
                        endMinutes: 720,
                        isFullDay: false,
                        roomType: type,
                        rates: settings.rates,
                      });
                      return (
                        <tr key={type}>
                          <td data-label="Type de salle">
                            <strong>{ROOM_TYPE_LABELS[type]}</strong>
                          </td>
                          <td data-label="Tarif horaire" className="tabular">
                            {formatCurrency(r.hourlyRate)} / h
                          </td>
                          <td data-label="Exemple 3 heures" className="tabular">
                            {formatCurrency(threeH.finalPrice)}
                          </td>
                          <td data-label="Journée complète" className="tabular">
                            <span style={{ color: 'var(--accent)', fontWeight: 500 }}>
                              {formatCurrency(r.dailyRate)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className={styles.rateNote}>
                Durée horaire maximale actuelle : {formatDuration(settings.maxDurationMinutes)}. L&apos;option Journée complète couvre{' '}
                {formatMinutesToTime(settings.openingStartMinutes)}–
                {formatMinutesToTime(settings.openingEndMinutes)} sans limite de durée.
              </p>
            </div>
          )}
        </section>

        {/* 4 Roles Tabbed Showcase */}
        <section id="equipe" className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={`${styles.sectionTitle} display-title`}>
              Pour toute <span className="accent-word">l&apos;équipe</span>
            </h2>
            <p className={styles.sectionSub}>
              Quatre espaces dédiés, chacun protégé par des contrôles d&apos;accès stricts selon le rôle.
            </p>
          </div>

          <div className={styles.roleShowcase}>
            <Tabs
              tabs={ROLE_TABS}
              activeId={activeRole}
              onChange={setActiveRole}
              ariaLabel="Rôles de la plateforme"
            />
            <div className={styles.rolePanel}>
              <div>
                <h3 className={styles.roleTitle}>{ROLE_DETAILS[activeRole].title}</h3>
                <p className={styles.roleSummary}>{ROLE_DETAILS[activeRole].summary}</p>
              </div>
              <ul className={styles.rolePoints}>
                {ROLE_DETAILS[activeRole].points.map((pt) => (
                  <li key={pt}>
                    <Check size={16} strokeWidth={1.5} className={styles.checkIcon} aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={`${styles.sectionTitle} display-title`}>
              Questions <span className="accent-word">fréquentes</span>
            </h2>
          </div>
          <Accordion items={FAQ_ITEMS} />
        </section>

        {/* Final CTA */}
        <section className={styles.finalBand}>
          <div className={styles.finalCopy}>
            <h2 className={`${styles.finalTitle} display-title`}>
              Prêt à réserver votre prochain <span className="accent-word">créneau</span>
            </h2>
            <p className={styles.sectionSub}>
              Créez un compte étudiant, développeur ou entrepreneur en quelques secondes, ou testez les 5 comptes de démonstration.
            </p>
          </div>
          <div className={styles.finalActions}>
            <Link to="/inscription">
              <Button size="lg">Créer un compte</Button>
            </Link>
            <Link to="/connexion">
              <Button variant="secondary" size="lg">
                Accéder à la démo
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <BrandMark size={20} />
            <span className={styles.footerNote}>
              <ShieldCheck size={14} strokeWidth={1.5} aria-hidden="true" />
              Prototype académique – ISIMS, Méthodes agiles.
            </span>
          </div>
          <div className={styles.footerLinks}>
            <Link to="/connexion">Connexion</Link>
            <Link to="/inscription">Inscription</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
