import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import { getHomePathForRole, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CLIENT_PROFILE_LABELS } from '../../domain/formatters';
import { ApiError, type ClientProfile } from '../../types/domain';
import { AuthAside } from './LoginPage';
import styles from './Auth.module.css';

function computeStrength(pwd: string): { score: number; label: string; color: string } {
  if (!pwd) return { score: 0, label: 'Minimum 6 caractères', color: 'var(--surface-2)' };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score <= 1) return { score: 1, label: 'Faible', color: 'var(--danger)' };
  if (score === 2) return { score: 2, label: 'Moyen', color: 'var(--warning)' };
  if (score === 3) return { score: 3, label: 'Solide', color: 'var(--success)' };
  return { score: 4, label: 'Très solide', color: 'var(--success)' };
}

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [profile, setProfile] = useState<ClientProfile>('etudiant');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = computeStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (password !== confirmPassword) {
      setFormError('Les deux mots de passe ne correspondent pas');
      return;
    }

    setSubmitting(true);
    try {
      const created = await signup({ fullName, email, password, profile });
      showToast('Compte créé avec succès', 'success');
      navigate(getHomePathForRole(created.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Impossible de créer le compte');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.splitLayout}>
      <AuthAside
        quote="Choisissez votre profil et réservez en autonomie"
        caption="Étudiants, lycéens, développeurs et entrepreneurs disposent d'un accès immédiat."
      />

      <main className={styles.formColumn}>
        <div className={styles.formBox}>
          <Link to="/" className={styles.mobileBrand}>
            <BrandMark />
          </Link>

          <div>
            <h1 className={styles.heading}>Créer un compte</h1>
            <p className={styles.subheading}>
              Renseignez vos informations pour accéder aux salles disponibles
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className={styles.errorBanner} role="alert" aria-live="assertive">
                {formError}
              </div>
            )}

            <FormField id="signup-name" label="Nom complet" required>
              <input
                id="signup-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nour Haddad"
              />
            </FormField>

            <FormField id="signup-email" label="Adresse e-mail" required>
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nour@exemple.tn"
              />
            </FormField>

            <FormField id="signup-profile" label="Profil" required>
              <select
                id="signup-profile"
                value={profile}
                onChange={(e) => setProfile(e.target.value as ClientProfile)}
              >
                {(Object.keys(CLIENT_PROFILE_LABELS) as ClientProfile[]).map((key) => (
                  <option key={key} value={key}>
                    {CLIENT_PROFILE_LABELS[key]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="signup-password" label="Mot de passe" required>
              <div className={styles.pwdWrap}>
                <input
                  id="signup-password"
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <div className={styles.strengthWrap} aria-live="polite">
              <div className={styles.strengthTrack}>
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={styles.strengthBar}
                    style={{
                      background: step <= strength.score ? strength.color : undefined,
                    }}
                  />
                ))}
              </div>
              <span className={styles.strengthLabel}>Robustesse : {strength.label}</span>
            </div>

            <FormField id="signup-confirm" label="Confirmer le mot de passe" required>
              <input
                id="signup-confirm"
                type={showPwd ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </FormField>

            <Button type="submit" size="lg" loading={submitting}>
              Créer mon compte
            </Button>
          </form>

          <div className={styles.linksRow}>
            <Link to="/connexion">Déjà inscrit ? Se connecter</Link>
          </div>
        </div>
      </main>
    </div>
  );
};
