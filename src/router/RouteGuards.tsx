import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/domain';
import { LoadingState } from '../components/common/LoadingState';

export const RequireAuth: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return <LoadingState label="Vérification de la session..." />;
  }
  if (!user) {
    return <Navigate to="/connexion" replace />;
  }
  return <Outlet />;
};

export const RequireRole: React.FC<{ allowedRoles: UserRole[] }> = ({
  allowedRoles,
}) => {
  const { user, loading } = useAuth();
  if (loading) {
    return <LoadingState label="Chargement..." />;
  }
  if (!user) {
    return <Navigate to="/connexion" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/acces-refuse" replace />;
  }
  return <Outlet />;
};

export const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return <LoadingState label="Chargement de Calma WorkSpace..." />;
  }
  if (!user) {
    return <Navigate to="/connexion" replace />;
  }
  return <Navigate to={getHomePathForRole(user.role)} replace />;
};
