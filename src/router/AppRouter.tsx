import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { AccessDeniedPage } from '../pages/auth/AccessDeniedPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { SignupPage } from '../pages/auth/SignupPage';
import { ClientPaymentsPage } from '../pages/client/ClientPaymentsPage';
import { ClientProfilePage } from '../pages/client/ClientProfilePage';
import { ClientReservationsPage } from '../pages/client/ClientReservationsPage';
import { ClientSearchPage } from '../pages/client/ClientSearchPage';
import { GerantAccountsPage } from '../pages/gerant/GerantAccountsPage';
import { GerantOccupancyPage } from '../pages/gerant/GerantOccupancyPage';
import { GerantReservationsPage } from '../pages/gerant/GerantReservationsPage';
import { GerantRoomsPage } from '../pages/gerant/GerantRoomsPage';
import { GerantRulesRatesPage } from '../pages/gerant/GerantRulesRatesPage';
import { LandingPage } from '../pages/landing/LandingPage';
import { PaiementHistoryPage } from '../pages/paiement/PaiementHistoryPage';
import { PaiementQueuePage } from '../pages/paiement/PaiementQueuePage';
import { SuiviPlanningPage } from '../pages/suivi/SuiviPlanningPage';
import { RequireAuth, RequireRole } from './RouteGuards';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/connexion" element={<LoginPage />} />
        <Route path="/inscription" element={<SignupPage />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route path="/acces-refuse" element={<AccessDeniedPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            {/* Client */}
            <Route element={<RequireRole allowedRoles={['client']} />}>
              <Route path="/client/rechercher" element={<ClientSearchPage />} />
              <Route path="/client/reservations" element={<ClientReservationsPage />} />
              <Route path="/client/paiements" element={<ClientPaymentsPage />} />
              <Route path="/client/profil" element={<ClientProfilePage />} />
            </Route>

            {/* Gérant */}
            <Route element={<RequireRole allowedRoles={['gerant']} />}>
              <Route path="/gerant/occupation" element={<GerantOccupancyPage />} />
              <Route path="/gerant/salles" element={<GerantRoomsPage />} />
              <Route path="/gerant/regles-tarifs" element={<GerantRulesRatesPage />} />
              <Route path="/gerant/comptes" element={<GerantAccountsPage />} />
              <Route path="/gerant/reservations" element={<GerantReservationsPage />} />
            </Route>

            {/* Agent de suivi */}
            <Route element={<RequireRole allowedRoles={['agent_suivi']} />}>
              <Route path="/suivi/planning" element={<SuiviPlanningPage />} />
            </Route>

            {/* Agent de paiement */}
            <Route element={<RequireRole allowedRoles={['agent_paiement']} />}>
              <Route path="/paiement/encaissements" element={<PaiementQueuePage />} />
              <Route path="/paiement/historique" element={<PaiementHistoryPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
