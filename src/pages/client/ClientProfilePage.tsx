import React, { useState } from 'react';
import { usersService } from '../../api/usersService';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CLIENT_PROFILE_LABELS } from '../../domain/formatters';
import type { ClientProfile } from '../../types/domain';

export const ClientProfilePage: React.FC = () => {
  const { user, setUser } = useAuth();
  const { showToast, showError } = useToast();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [profile, setProfile] = useState<ClientProfile>(user?.profile ?? 'etudiant');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await usersService.updateOwnProfile({
        fullName,
        email,
        profile,
      });
      setUser(updated);
      showToast('Profil mis à jour', 'success');
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mon profil</h1>
          <p className="page-subtitle">
            Actualisez vos coordonnées et votre catégorie d&apos;utilisateur
          </p>
        </div>
      </div>

      <section className="card">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField id="profile-name" label="Nom complet" required>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </FormField>

          <FormField id="profile-email" label="Adresse e-mail" required>
            <input
              id="profile-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <FormField id="profile-type" label="Catégorie de profil" required>
            <select
              id="profile-type"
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

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" loading={saving}>
              Enregistrer
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
};
