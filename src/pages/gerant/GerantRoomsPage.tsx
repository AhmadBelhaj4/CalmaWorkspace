import React, { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { roomsService, type RoomInput } from '../../api/roomsService';
import { subscribeStorageChanges } from '../../api/storage';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ChipToggle } from '../../components/common/Controls';
import { Drawer } from '../../components/common/Drawer';
import { EmptyState } from '../../components/common/EmptyState';
import { FormField } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import {
  EQUIPMENT_LABELS,
  formatEquipmentLabel,
  ROOM_TYPE_LABELS,
} from '../../domain/formatters';
import type { Room, RoomType } from '../../types/domain';

const EMPTY_FORM: RoomInput = {
  name: '',
  type: 'multi-personnes',
  capacity: 4,
  equipment: ['prise'],
  description: '',
};

const EQUIPMENT_KEYS = Object.keys(EQUIPMENT_LABELS);

export const GerantRoomsPage: React.FC = () => {
  const { showToast, showError } = useToast();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [form, setForm] = useState<RoomInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Inline row edit state
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineName, setInlineName] = useState('');
  const [inlineCap, setInlineCap] = useState(1);

  const loadRooms = useCallback(async () => {
    try {
      const data = await roomsService.listRooms();
      setRooms(data);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    void loadRooms();
    return subscribeStorageChanges(() => void loadRooms());
  }, [loadRooms]);

  const openCreate = () => {
    setEditingRoom(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  };

  const openDrawerEdit = (room: Room) => {
    setEditingRoom(room);
    setForm({
      name: room.name,
      type: room.type,
      capacity: room.capacity,
      equipment: [...room.equipment],
      description: room.description,
    });
    setDrawerOpen(true);
  };

  const startInlineEdit = (room: Room) => {
    setInlineEditId(room.id);
    setInlineName(room.name);
    setInlineCap(room.capacity);
  };

  const saveInlineEdit = async (room: Room) => {
    setSaving(true);
    try {
      await roomsService.updateRoom(room.id, {
        name: inlineName,
        type: room.type,
        capacity: room.type === 'individuelle' ? 1 : inlineCap,
        equipment: room.equipment,
        description: room.description,
      });
      showToast('Salle mise à jour', 'success');
      setInlineEditId(null);
      await loadRooms();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const toggleEquipment = (key: string) => {
    setForm((prev) => ({
      ...prev,
      equipment: prev.equipment.includes(key)
        ? prev.equipment.filter((k) => k !== key)
        : [...prev.equipment, key],
    }));
  };

  const handleSaveDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingRoom) {
        await roomsService.updateRoom(editingRoom.id, form);
        showToast('Salle mise à jour', 'success');
      } else {
        await roomsService.createRoom(form);
        showToast('Salle ajoutée', 'success');
      }
      setDrawerOpen(false);
      await loadRooms();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (room: Room) => {
    setDeletingId(room.id);
    try {
      await roomsService.deleteRoom(room.id);
      showToast(`Salle « ${room.name} » supprimée`, 'success');
      await loadRooms();
    } catch (err) {
      showError(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Configuration des salles</h1>
          <p className="page-subtitle">
            Ajoutez des salles, ajustez rapidement la capacité en ligne ou ouvrez le panneau complet
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
          Ajouter une salle
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Chargement des salles" rows={4} />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="Aucune salle configurée"
          description="Ajoutez une première salle pour ouvrir les réservations"
          action={<Button onClick={openCreate}>Ajouter une salle</Button>}
        />
      ) : (
        <div className="table-wrap table-responsive">
          <table>
            <thead>
              <tr>
                <th>Salle</th>
                <th>Type</th>
                <th>Capacité</th>
                <th>Équipements</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => {
                const isInline = inlineEditId === room.id;
                return (
                  <tr key={room.id}>
                    <td data-label="Salle">
                      {isInline ? (
                        <input
                          aria-label="Nom de la salle"
                          value={inlineName}
                          onChange={(e) => setInlineName(e.target.value)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-strong)',
                            background: 'var(--bg)',
                            color: 'var(--text)',
                          }}
                        />
                      ) : (
                        <div>
                          <strong style={{ fontWeight: 500 }}>{room.name}</strong>
                          {room.description && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {room.description}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td data-label="Type">
                      <Badge tone="accent">{ROOM_TYPE_LABELS[room.type]}</Badge>
                    </td>
                    <td data-label="Capacité" className="tabular">
                      {isInline ? (
                        <input
                          aria-label="Capacité"
                          type="number"
                          min={1}
                          max={200}
                          disabled={room.type === 'individuelle'}
                          value={room.type === 'individuelle' ? 1 : inlineCap}
                          onChange={(e) => setInlineCap(Number(e.target.value) || 1)}
                          style={{
                            width: 78,
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-strong)',
                            background: 'var(--bg)',
                            color: 'var(--text)',
                          }}
                        />
                      ) : (
                        `${room.capacity} place${room.capacity > 1 ? 's' : ''}`
                      )}
                    </td>
                    <td data-label="Équipements">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {room.equipment.map((eq) => (
                          <Badge key={eq} tone="neutral">
                            {formatEquipmentLabel(eq)}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td data-label="Actions">
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {isInline ? (
                          <>
                            <Button
                              size="sm"
                              loading={saving}
                              onClick={() => saveInlineEdit(room)}
                              aria-label="Valider"
                            >
                              <Check size={15} strokeWidth={1.5} />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setInlineEditId(null)}
                              aria-label="Annuler"
                            >
                              <X size={15} strokeWidth={1.5} />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => startInlineEdit(room)}
                              aria-label={`Édition rapide ${room.name}`}
                            >
                              <Pencil size={15} strokeWidth={1.5} />
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openDrawerEdit(room)}
                            >
                              Modifier
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              loading={deletingId === room.id}
                              onClick={() => handleDelete(room)}
                              aria-label={`Supprimer ${room.name}`}
                            >
                              <Trash2 size={15} strokeWidth={1.5} />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRoom ? `Modifier « ${editingRoom.name} »` : 'Ajouter une salle'}
        subtitle="Les modifications prennent effet immédiatement sur les disponibilités"
      >
        <form onSubmit={handleSaveDrawer} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField id="room-name" label="Nom de la salle" required>
            <input
              id="room-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Salle Kélibia"
            />
          </FormField>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <FormField id="room-type" label="Type de salle" required>
              <select
                id="room-type"
                value={form.type}
                onChange={(e) => {
                  const nextType = e.target.value as RoomType;
                  setForm((prev) => ({
                    ...prev,
                    type: nextType,
                    capacity: nextType === 'individuelle' ? 1 : Math.max(2, prev.capacity),
                  }));
                }}
              >
                {(Object.keys(ROOM_TYPE_LABELS) as RoomType[]).map((t) => (
                  <option key={t} value={t}>
                    {ROOM_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="room-cap" label="Capacité (places)" required>
              <input
                id="room-cap"
                type="number"
                min={1}
                max={200}
                value={form.capacity}
                disabled={form.type === 'individuelle'}
                onChange={(e) =>
                  setForm({ ...form, capacity: Number.parseInt(e.target.value, 10) || 1 })
                }
              />
            </FormField>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Équipements</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {EQUIPMENT_KEYS.map((key) => (
                <ChipToggle
                  key={key}
                  selected={form.equipment.includes(key)}
                  onToggle={() => toggleEquipment(key)}
                >
                  {EQUIPMENT_LABELS[key]}
                </ChipToggle>
              ))}
            </div>
          </div>

          <FormField id="room-desc" label="Description">
            <textarea
              id="room-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Ambiance, configuration, particularités..."
            />
          </FormField>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={saving}>
              {editingRoom ? 'Enregistrer' : 'Ajouter la salle'}
            </Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
};
