import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { subscribeStorageChanges } from '../../api/storage';
import { usersService } from '../../api/usersService';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Drawer } from '../../components/common/Drawer';
import { FormField } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import { CLIENT_PROFILE_LABELS, ROLE_LABELS } from '../../domain/formatters';
import type { PublicUser } from '../../types/domain';

export const GerantAccountsPage: React.FC = () => {
  const { showToast, showError } = useToast();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'agent_suivi' | 'agent_paiement'>('agent_suivi');

  const load = useCallback(async () => {
    try {
      const data = await usersService.listAllUsers();
      setUsers(data);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    void load();
    return subscribeStorageChanges(() => void load());
  }, [load]);

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await usersService.createStaffAccount({ fullName, email, password, role });
      showToast('Compte agent créé', 'success');
      setFullName('');
      setEmail('');
      setPassword('');
      setDrawerOpen(false);
      await load();
    } catch (err) {
      showError(err);
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (target: PublicUser) => {
    setTogglingId(target.id);
    try {
      const updated = await usersService.toggleUserActive(target.id, !target.isActive);
      showToast(
        updated.isActive
          ? `Compte de ${updated.fullName} activé`
          : `Compte de ${updated.fullName} désactivé`,
        'info'
      );
      await load();
    } catch (err) {
      showError(err);
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return <LoadingState label="Chargement des comptes" rows={3} />;
  }

  const staffUsers = users.filter((u) => u.role !== 'client');
  const clientUsers = users.filter((u) => u.role === 'client');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Comptes utilisateurs</h1>
          <p className="page-subtitle">
            Créez les comptes de l&apos;équipe et gérez l&apos;accès des clients inscrits
          </p>
        </div>
        <Button onClick={() => setDrawerOpen(true)}>
          <UserPlus size={16} strokeWidth={1.5} aria-hidden="true" />
          Créer un agent
        </Button>
      </div>

      <section>
        <h2 style={{ fontSize: '1.08rem', fontWeight: 500, marginBottom: 12 }}>
          Équipe du centre ({staffUsers.length})
        </h2>
        <div className="table-wrap table-responsive">
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>E-mail</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {staffUsers.map((u) => (
                <tr key={u.id}>
                  <td data-label="Nom">
                    <strong style={{ fontWeight: 500 }}>{u.fullName}</strong>
                  </td>
                  <td data-label="E-mail" className="mono" style={{ fontSize: '0.84rem' }}>
                    {u.email}
                  </td>
                  <td data-label="Rôle">
                    <Badge tone="accent">{ROLE_LABELS[u.role]}</Badge>
                  </td>
                  <td data-label="Statut">
                    <Badge tone={u.isActive ? 'success' : 'danger'} withDot>
                      {u.isActive ? 'Actif' : 'Désactivé'}
                    </Badge>
                  </td>
                  <td data-label="Action">
                    {u.role === 'gerant' ? (
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Protégé
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant={u.isActive ? 'secondary' : 'primary'}
                        loading={togglingId === u.id}
                        onClick={() => handleToggleActive(u)}
                      >
                        {u.isActive ? 'Désactiver' : 'Réactiver'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.08rem', fontWeight: 500, marginBottom: 12 }}>
          Comptes clients ({clientUsers.length})
        </h2>
        <div className="table-wrap table-responsive">
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>E-mail</th>
                <th>Profil</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {clientUsers.map((u) => (
                <tr key={u.id}>
                  <td data-label="Nom">
                    <strong style={{ fontWeight: 500 }}>{u.fullName}</strong>
                  </td>
                  <td data-label="E-mail" className="mono" style={{ fontSize: '0.84rem' }}>
                    {u.email}
                  </td>
                  <td data-label="Profil">
                    {u.profile ? CLIENT_PROFILE_LABELS[u.profile] : '—'}
                  </td>
                  <td data-label="Statut">
                    <Badge tone={u.isActive ? 'success' : 'danger'} withDot>
                      {u.isActive ? 'Actif' : 'Désactivé'}
                    </Badge>
                  </td>
                  <td data-label="Action">
                    <Button
                      size="sm"
                      variant={u.isActive ? 'danger' : 'primary'}
                      loading={togglingId === u.id}
                      onClick={() => handleToggleActive(u)}
                    >
                      {u.isActive ? 'Désactiver' : 'Réactiver'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Créer un compte agent"
        subtitle="Agent de suivi ou Agent de paiement"
      >
        <form onSubmit={handleCreateAgent} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField id="agent-role" label="Rôle de l'agent" required>
            <select
              id="agent-role"
              value={role}
              onChange={(e) =>
                setRole(e.target.value as 'agent_suivi' | 'agent_paiement')
              }
            >
              <option value="agent_suivi">Agent de suivi</option>
              <option value="agent_paiement">Agent de paiement</option>
            </select>
          </FormField>

          <FormField id="agent-name" label="Nom complet" required>
            <input
              id="agent-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </FormField>

          <FormField id="agent-email" label="Adresse e-mail" required>
            <input
              id="agent-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <FormField id="agent-pwd" label="Mot de passe initial" hint="6 caractères minimum" required>
            <input
              id="agent-pwd"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={creating}>
              Créer le compte
            </Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
};
