import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { getHomePathForRole, useAuth } from '../../context/AuthContext';
import styles from './Auth.module.css';

export const AccessDeniedPage: React.FC = () => {
  const { user } = useAuth();
  const target = user ? getHomePathForRole(user.role) : '/connexion';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'var(--bg)',
      }}
    >
      <div className="card" style={{ maxWidth: 440, width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ShieldAlert size={28} strokeWidth={1.5} style={{ color: 'var(--danger)' }} aria-hidden="true" />
        <h1 className={styles.heading}>Accès refusé</h1>
        <p className={styles.subheading}>
          Votre rôle actuel ne dispose pas des autorisations nécessaires pour consulter cet écran.
        </p>
        <div>
          <Link to={target}>
            <Button>Retourner à mon espace</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
