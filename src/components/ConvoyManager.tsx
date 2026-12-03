import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {showConfirm, showToast} from '../alerts';
import {
  fetchTripConvoy,
  updateTripConvoyRequest,
} from '../api/keepersApi';
import {Avatar} from './Avatar';
import {Button} from './Button';
import {ConvoySection} from './ConvoySection';
import {spacing, typography, useThemeColors} from '../theme';
import {
  ConvoyMember,
  TripConvoy,
  moveDriver,
  roleLabel,
} from '../utils/convoyOrder';

type Props = {
  tripId: string;
  currentUserId?: string | null;
  canManage: boolean;
  onSaved?: (convoy: TripConvoy) => void;
};

export function ConvoyManager({
  tripId,
  currentUserId,
  canManage,
  onSaved,
}: Props) {
  const theme = useThemeColors();
  const [convoy, setConvoy] = useState<TripConvoy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [driverIds, setDriverIds] = useState<string[]>([]);
  const [supportId, setSupportId] = useState<string | null>(null);
  const [baseline, setBaseline] = useState<{
    driverIds: string[];
    supportId: string | null;
    version: string | null;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTripConvoy(tripId);
      setConvoy(data);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String((err as {message: string}).message)
          : 'Unable to load convoy.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [tripId]);

  const driverLookup = useMemo(() => {
    const map = new Map<string, ConvoyMember>();
    (convoy?.drivers || []).forEach(d => map.set(d.member.id, d.member));
    (convoy?.supportCandidates || []).forEach(c => map.set(c.id, c));
    if (convoy?.support) map.set(convoy.support.member.id, convoy.support.member);
    return map;
  }, [convoy]);

  const beginEdit = () => {
    if (!convoy || !canManage) return;
    const ids = convoy.drivers.map(d => d.member.id);
    const nextSupport = convoy.support?.member.id || null;
    setDriverIds(ids);
    setSupportId(nextSupport);
    setBaseline({
      driverIds: ids,
      supportId: nextSupport,
      version: convoy.version,
    });
    setEditing(true);
  };

  const cancelEdit = () => {
    if (!baseline) {
      setEditing(false);
      return;
    }
    const dirty =
      supportId !== baseline.supportId ||
      driverIds.join(',') !== baseline.driverIds.join(',');
    if (!dirty) {
      setEditing(false);
      return;
    }
    void showConfirm({
      title: 'Discard convoy changes?',
      message: 'Unsaved lineup changes will be lost.',
      cancelText: 'Keep editing',
      confirmText: 'Discard',
      destructive: true,
      onConfirm: () => {
        setEditing(false);
        setDriverIds(baseline.driverIds);
        setSupportId(baseline.supportId);
      },
    });
  };

  const save = async () => {
    if (!baseline) return;
    setSaving(true);
    const previous = convoy;
    try {
      const updated = await updateTripConvoyRequest(tripId, {
        supportUserId: supportId,
        driverUserIds: driverIds,
        expectedVersion: baseline.version,
      });
      setConvoy(updated);
      setEditing(false);
      setBaseline(null);
      onSaved?.(updated);
      showToast({type: 'success', message: 'Convoy lineup saved'});
    } catch (err) {
      setConvoy(previous);
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as {message: string}).message)
          : 'Unable to save convoy.';
      showToast({type: 'error', message});
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as {code: string}).code === 'CONVOY_VERSION_CONFLICT'
      ) {
        await load();
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const onMove = (from: number, to: number) => {
    setDriverIds(prev => moveDriver(prev, from, to));
  };

  if (!canManage) {
    return (
      <ConvoySection
        convoy={convoy}
        loading={loading}
        error={error}
        currentUserId={currentUserId}
      />
    );
  }

  if (!editing) {
    return (
      <View>
        <ConvoySection
          convoy={convoy}
          loading={loading}
          error={error}
          currentUserId={currentUserId}
        />
        <View style={styles.actions}>
          <Button
            label="Manage convoy"
            variant="secondary"
            onPress={beginEdit}
            disabled={loading || !convoy}
          />
          <Button
            label="Refresh"
            variant="ghost"
            onPress={() => void load()}
            disabled={loading}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.editWrap}>
      <Text style={[styles.eyebrow, {color: theme.textMuted}]}>
        Convoy management
      </Text>
      <Text style={[styles.hint, {color: theme.textMuted}]}>
        Leader is always the trip organizer. Reorder drivers and assign Support.
      </Text>

      {convoy?.leader ? (
        <View style={[styles.roleCard, {borderColor: theme.border}]}>
          <Text style={[styles.roleTag, {color: theme.textMuted}]}>Leader</Text>
          <View style={styles.memberRow}>
            <Avatar uri={convoy.leader.member.avatar || ''} size={40} />
            <Text style={[styles.memberName, {color: theme.text}]}>
              {convoy.leader.member.name}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={[styles.roleCard, {borderColor: theme.border}]}>
        <View style={styles.supportHeader}>
          <Text style={[styles.roleTag, {color: theme.textMuted}]}>Support</Text>
          <Pressable onPress={() => setPickerOpen(true)} hitSlop={8}>
            <Text style={[styles.link, {color: theme.text}]}>
              {supportId ? 'Change' : 'Assign'}
            </Text>
          </Pressable>
        </View>
        {supportId && driverLookup.get(supportId) ? (
          <View style={styles.memberRow}>
            <Avatar
              uri={driverLookup.get(supportId)?.avatar || ''}
              size={40}
            />
            <Text style={[styles.memberName, {color: theme.text}]}>
              {driverLookup.get(supportId)?.name}
            </Text>
            <Pressable
              onPress={() => {
                const member = driverLookup.get(supportId!);
                if (member) {
                  setSupportId(null);
                  setDriverIds(prev =>
                    prev.includes(member.id) ? prev : [...prev, member.id],
                  );
                } else {
                  setSupportId(null);
                }
              }}
              hitSlop={8}>
              <Text style={[styles.linkMuted, {color: theme.textMuted}]}>
                Clear
              </Text>
            </Pressable>
          </View>
        ) : (
          <Text style={[styles.hint, {color: theme.textMuted}]}>
            No Support assigned
          </Text>
        )}
      </View>

      <Text style={[styles.roleTag, {color: theme.textMuted, marginTop: spacing.md}]}>
        Drivers
      </Text>
      {driverIds.length === 0 ? (
        <Text style={[styles.hint, {color: theme.textMuted}]}>
          No drivers in the active lineup
        </Text>
      ) : (
        driverIds.map((id, index) => {
          const member = driverLookup.get(id);
          if (!member) return null;
          const isDragging = dragIndex === index;
          return (
            <View
              key={id}
              style={[
                styles.driverRow,
                {
                  borderColor: theme.border,
                  backgroundColor: isDragging ? theme.bgMuted : theme.surface,
                },
              ]}>
              <Pressable
                accessibilityLabel={`Drag handle for ${member.name}`}
                onLongPress={() => setDragIndex(index)}
                onPressOut={() => setDragIndex(null)}
                style={styles.dragHandle}>
                <Text style={{color: theme.textMuted}}>☰</Text>
              </Pressable>
              <Text style={[styles.pos, {color: theme.textMuted}]}>
                {index + 1}
              </Text>
              <Avatar uri={member.avatar || ''} size={36} />
              <View style={styles.driverCopy}>
                <Text style={[styles.memberName, {color: theme.text}]} numberOfLines={1}>
                  {member.name}
                </Text>
                <Text style={[styles.meta, {color: theme.textMuted}]}>
                  {roleLabel('driver', index + 1)}
                </Text>
              </View>
              <View style={styles.moveCol}>
                <Pressable
                  accessibilityLabel="Move up"
                  disabled={index === 0}
                  onPress={() => onMove(index, index - 1)}
                  style={styles.moveBtn}>
                  <Text style={{color: index === 0 ? theme.border : theme.text}}>
                    ▲
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="Move down"
                  disabled={index === driverIds.length - 1}
                  onPress={() => onMove(index, index + 1)}
                  style={styles.moveBtn}>
                  <Text
                    style={{
                      color:
                        index === driverIds.length - 1
                          ? theme.border
                          : theme.text,
                    }}>
                    ▼
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}

      {dragIndex != null ? (
        <View style={styles.dragHintRow}>
          <Text style={[styles.hint, {color: theme.textMuted}]}>
            Drag mode · tap ▲ / ▼ to place Driver {dragIndex + 1}
          </Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button label="Save convoy" onPress={() => void save()} loading={saving} />
        <Button
          label="Cancel"
          variant="ghost"
          onPress={cancelEdit}
          disabled={saving}
        />
      </View>

      <Modal visible={pickerOpen} transparent animationType="fade">
        <Pressable style={styles.modalBackdrop} onPress={() => setPickerOpen(false)}>
          <Pressable
            style={[styles.modalSheet, {backgroundColor: theme.surface}]}
            onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, {color: theme.text}]}>
              Assign Support
            </Text>
            <Text style={[styles.hint, {color: theme.textMuted}]}>
              Eligible Pre-Marshall or Marshall with an active registration.
            </Text>
            {(convoy?.supportCandidates || []).length === 0 ? (
              <Text style={[styles.hint, {color: theme.textMuted, marginTop: spacing.md}]}>
                No eligible Support candidates for this trip.
              </Text>
            ) : (
              (convoy?.supportCandidates || []).map(candidate => (
                <Pressable
                  key={candidate.id}
                  style={[styles.candidateRow, {borderColor: theme.border}]}
                  onPress={() => {
                    const previousSupport = supportId;
                    setSupportId(candidate.id);
                    setDriverIds(prev => {
                      let next = prev.filter(id => id !== candidate.id);
                      if (previousSupport && previousSupport !== candidate.id) {
                        next = next.includes(previousSupport)
                          ? next
                          : [...next, previousSupport];
                      }
                      return next;
                    });
                    setPickerOpen(false);
                  }}>
                  <Avatar uri={candidate.avatar || ''} size={36} />
                  <View style={styles.driverCopy}>
                    <Text style={[styles.memberName, {color: theme.text}]}>
                      {candidate.name}
                    </Text>
                    <Text style={[styles.meta, {color: theme.textMuted}]}>
                      {candidate.membershipLevel || 'Member'}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
            <Button
              label="Close"
              variant="secondary"
              onPress={() => setPickerOpen(false)}
              style={{marginTop: spacing.md}}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {saving ? (
        <View style={styles.savingOverlay} pointerEvents="none">
          <ActivityIndicator color={theme.text} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  editWrap: {
    marginTop: spacing.lg,
  },
  eyebrow: {
    ...typography.label,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontSize: 11,
  },
  hint: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  roleCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  roleTag: {
    ...typography.label,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontSize: 10,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  memberName: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  supportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  link: {
    ...typography.label,
  },
  linkMuted: {
    ...typography.caption,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.xs,
  },
  dragHandle: {
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  pos: {
    ...typography.label,
    width: 18,
    textAlign: 'center',
  },
  driverCopy: {
    flex: 1,
    minWidth: 0,
  },
  meta: {
    ...typography.caption,
  },
  moveCol: {
    alignItems: 'center',
  },
  moveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dragHintRow: {
    marginTop: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,17,16,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    maxHeight: '70%',
  },
  modalTitle: {
    ...typography.title,
  },
  candidateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  savingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(243,240,234,0.35)',
  },
});
