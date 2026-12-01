import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../../api/authService';
import { BrandMark } from '../../components/common/BrandMark';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import { formatDateTimeFr } from '../../domain/formatters';
import { ApiError, type SimulatedEmail } from '../../types/domain';
import { AuthAside } from './LoginPage';
import styles from './Auth.module.css';

export const ForgotPasswordPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tokenParam = searchParams.get('token') ?? '';

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mailbox, setMailbox] = useState<SimulatedEmail[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const loadMailbox = async () => {
    const items = await authService.getSimulatedMailbox();
    setMailbox(items);
  };

  useEffect(() => {
    void loadMailbox();
  }, []);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    try {
      await authService.requestPasswordReset(email);
      setStatusMsg(
        'Si un compte correspond à cette adresse, un lien a été déposé dans la boîte mail simulée ci-dessous.'
      );
      await loadMailbox();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Erreur lors de la demande');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (newPassword !== confirmPassword) {
      setErrorMsg('Les deux mots de passe ne correspondent pas');
      return;
    }

    setLoading(true);
    try {
      await authService.confirmPasswordReset(tokenParam, newPassword);
      setStatusMsg('Mot de passe mis à jour. Vous pouvez vous connecter.');
      setNewPassword('');
      setConfirmPassword('');
      setSearchParams({});
      await loadMailbox();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Impossible de réinitialiser le mot de passe'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.splitLayout}>
      <AuthAside
        quote="Récupérez votre accès en toute simplicité"
        caption="Ce prototype utilise une boîte mail simulée locale pour tester la réinitialisation."
      />

      <main className={styles.formColumn}>
        <div className={styles.formBox}>
          <Link to="/" className={styles.mobileBrand}>
            <BrandMark />
          </Link>

          <div>
            <h1 className={styles.heading}>
              {tokenParam ? 'Nouveau mot de passe' : 'Mot de passe oublié'}
            </h1>
            <p className={styles.subheading}>
              {tokenParam
                ? 'Définissez votre nouveau mot de passe'
                : 'Recevez un lien dans la boîte mail simulée'}
            </p>
          </div>

          {errorMsg && (
            <div className={styles.errorBanner} role="alert" aria-live="assertive">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className={styles.successBanner} role="status" aria-live="polite">
              {statusMsg}
            </div>
          )}

          {!tokenParam ? (
            <form className={styles.form} onSubmit={handleRequestReset}>
              <FormField id="reset-email" label="Adresse e-mail du compte" required>
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="amina@calma.tn"
                />
              </FormField>
              <Button type="submit" size="lg" loading={loading}>
                Envoyer le lien de réinitialisation
              </Button>
            </form>
          ) : (
            <form className={styles.form} onSubmit={handleConfirmReset}>
              <FormField id="new-pwd" label="Nouveau mot de passe" hint="6 caractères minimum" required>
                <input
                  id="new-pwd"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </FormField>
              <FormField id="confirm-pwd" label="Confirmer le mot de passe" required>
                <input
                  id="confirm-pwd"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </FormField>
              <Button type="submit" size="lg" loading={loading}>
                Valider le nouveau mot de passe
              </Button>
            </form>
          )}

          <div className={styles.linksRow}>
            <Link to="/connexion">Retour à la connexion</Link>
          </div>
        </div>

        <section className={styles.mailboxPanel} aria-label="Boîte mail simulée">
          <h2 className={styles.mailboxTitle}>Boîte mail simulée</h2>
          {mailbox.length === 0 ? (
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Aucun e-mail de réinitialisation pour le moment
            </p>
          ) : (
            mailbox.map((mail) => (
              <div key={mail.id} className={styles.mailItem}>
                <div>
                  <strong>À :</strong> {mail.toEmail} ·{' '}
                  <span style={{ color: 'var(--text-muted)' }}>
                    {formatDateTimeFr(mail.createdAt)}
                  </span>
                </div>
                <div>{mail.subject}</div>
                {mail.used ? (
                  <span style={{ color: 'var(--text-muted)' }}>Lien déjà utilisé</span>
                ) : (
                  <Link to={`/mot-de-passe-oublie?token=${mail.resetToken}`}>
                    Ouvrir le lien de réinitialisation
                  </Link>
                )}
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
};
