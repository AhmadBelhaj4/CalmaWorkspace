import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { DEMO_ACCOUNTS } from '../../api/seed';
import { BrandMark } from '../../components/common/BrandMark';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import { getHomePathForRole, useAuth } from '../../context/AuthContext';
import { ApiError } from '../../types/domain';
import styles from './Auth.module.css';

export const AuthAside: React.FC<{ quote: string; caption: string }> = ({
  quote,
  caption,
}) => (
  <aside className={styles.asidePanel}>
    <Link to="/" aria-label="Retour à l'accueil">
      <BrandMark />
    </Link>

    <div className={styles.asideVisual}>
      <svg viewBox="0 0 280 150" fill="none" style={{ width: '100%', maxWidth: 260 }} aria-hidden="true">
        <rect x="20" y="106" width="240" height="8" rx="4" fill="#27403A" />
        <path d="M72 106V54C72 42 80 34 92 34H110" stroke="#ECE7DB" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M104 34H128L134 48H98L104 34Z" fill="#E9B872" />
        <path d="M98 48L82 106H150L134 48H98Z" fill="rgba(233,184,114,0.12)" />
        <rect x="166" y="88" width="62" height="18" rx="4" fill="#1E302B" stroke="rgba(236,231,219,0.2)" />
        <rect x="174" y="74" width="46" height="14" rx="3" fill="#1E302B" stroke="rgba(236,231,219,0.16)" />
      </svg>
      <p className={styles.quote}>{quote}</p>
      <p className={styles.quoteAuthor}>{caption}</p>
    </div>

    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
      Calma WorkSpace · Gestion des salles et réservations
    </p>
  </aside>
);

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setEmailError('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Adresse e-mail invalide');
      return;
    }
    if (!password) {
      setFormError('Veuillez saisir votre mot de passe');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Connexion impossible');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.splitLayout}>
      <AuthAside
        quote="Un cadre calme pour travailler sans friction"
        caption="Cabines individuelles, salles de réunion et suivi transparent."
      />

      <main className={styles.formColumn}>
        <div className={styles.formBox}>
          <Link to="/" className={styles.mobileBrand}>
            <BrandMark />
          </Link>

          <div>
            <h1 className={styles.heading}>Connexion</h1>
            <p className={styles.subheading}>
              Accédez à votre espace personnel selon votre profil
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className={styles.errorBanner} role="alert" aria-live="assertive">
                {formError}
              </div>
            )}

            <FormField id="login-email" label="Adresse e-mail" error={emailError} required>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(emailError) || undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemple@calma.tn"
              />
            </FormField>

            <FormField id="login-password" label="Mot de passe" required>
              <div className={styles.pwdWrap}>
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Votre mot de passe"
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPwd ? <EyeOff size={17} strokeWidth={1.5} /> : <Eye size={17} strokeWidth={1.5} />}
                </button>
              </div>
            </FormField>

            <Button type="submit" size="lg" loading={submitting}>
              Se connecter
            </Button>
          </form>

          <div className={styles.linksRow}>
            <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
            <Link to="/inscription">Créer un compte client</Link>
          </div>
        </div>

        <details className={styles.demoBox}>
          <summary className={styles.demoSummary}>Comptes de démonstration</summary>
          <div className={styles.demoList}>
            {DEMO_ACCOUNTS.map((acc) => (
              <div key={acc.email} className={styles.demoItem}>
                <span>
                  {acc.roleLabel} — {acc.fullName}
                </span>
                <span className={styles.demoCreds}>
                  {acc.email} / {acc.password}
                </span>
              </div>
            ))}
          </div>
        </details>
      </main>
    </div>
  );
};
