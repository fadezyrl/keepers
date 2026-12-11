import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  fetchMyVehicles,
  fetchReadinessRequirements,
} from '../api/keepersApi';
import {GarageVehicle, JoinTripOptions, VehicleReadinessRequirement} from '../types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../theme';
import {Button} from './Button';
import {Icon} from './Icon';

interface VehicleReadinessSheetProps {
  visible: boolean;
  submitting?: boolean;
  /** Preserve selections across failed join attempts */
  initialSelectedIds?: string[];
  initialVehicleId?: string | null;
  onCancel: () => void;
  onContinue: (payload: JoinTripOptions) => void;
}

export function VehicleReadinessSheet({
  visible,
  submitting = false,
  initialSelectedIds = [],
  initialVehicleId = null,
  onCancel,
  onContinue,
}: VehicleReadinessSheetProps) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [items, setItems] = useState<VehicleReadinessRequirement[]>([]);
  const [vehicles, setVehicles] = useState<GarageVehicle[]>([]);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(initialSelectedIds),
  );
  const [vehicleId, setVehicleId] = useState<string | null>(initialVehicleId);
  const [passengersCount, setPassengersCount] = useState('0');
  const [childrenCount, setChildrenCount] = useState('0');
  const [petsCount, setPetsCount] = useState('0');
  const [campingMode, setCampingMode] = useState<
    'day' | 'camping' | 'overnight' | null
  >('day');
  const [meetingPointNote, setMeetingPointNote] = useState('');
  const [safetyAccepted, setSafetyAccepted] = useState(false);
  const [emergencyConfirmed, setEmergencyConfirmed] = useState(false);

  const initialKey = initialSelectedIds.slice().sort().join(',');

  useEffect(() => {
    if (!visible) return;
    setSelected(new Set(initialSelectedIds));
    setVehicleId(initialVehicleId);
    setSafetyAccepted(false);
    setEmergencyConfirmed(false);
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [next, garage] = await Promise.all([
          fetchReadinessRequirements(),
          fetchMyVehicles().catch(() => [] as GarageVehicle[]),
        ]);
        if (cancelled) return;
        setItems(next);
        setVehicles(garage);
        if (!initialVehicleId) {
          const primary = garage.find(v => v.isPrimary) || garage[0];
          setVehicleId(primary?.id || null);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Unable to load readiness checklist.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync when sheet opens / preserved ids change
  }, [visible, initialKey, initialVehicleId]);

  const selectedCount = selected.size;
  const counterLabel = useMemo(
    () => `${selectedCount} readiness items selected`,
    [selectedCount],
  );

  const toggle = (id: string) => {
    if (submitting) return;
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const parseCount = (value: string) => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.floor(n);
  };

  const canContinue = safetyAccepted && emergencyConfirmed && !loading && !loadError;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={submitting ? undefined : onCancel}>
      <Pressable
        style={styles.backdrop}
        onPress={submitting ? undefined : onCancel}
      />
      <View
        style={[
          surfaces.sheet,
          styles.sheet,
          {paddingBottom: Math.max(insets.bottom, spacing.md)},
        ]}>
        <View style={[styles.handle, {backgroundColor: theme.border}]} />
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={[styles.eyebrow, {color: theme.textMuted}]}>
              Before you join
            </Text>
            <Text style={[styles.title, {color: theme.text}]}>
              Registration details
            </Text>
            <Text style={[styles.subtitle, {color: theme.textMuted}]}>
              Choose a vehicle, confirm safety, then optional readiness items.
            </Text>
          </View>
          <Pressable
            onPress={submitting ? undefined : onCancel}
            hitSlop={10}
            disabled={submitting}>
            <Icon name="close" color={theme.text} />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={theme.text} />
            <Text style={[styles.loadingText, {color: theme.textMuted}]}>
              Loading registration…
            </Text>
          </View>
        ) : loadError ? (
          <View style={styles.loadingBox}>
            <Text style={[styles.loadingText, {color: theme.textMuted}]}>
              {loadError}
            </Text>
            <Button
              label="Dismiss"
              variant="ghost"
              onPress={onCancel}
              style={{marginTop: spacing.sm}}
            />
          </View>
        ) : (
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}>
            <Text style={[styles.sectionLabel, {color: theme.textMuted}]}>
              Vehicle from garage
            </Text>
            {vehicles.length === 0 ? (
              <Text style={[styles.hint, {color: theme.textMuted}]}>
                No garage vehicles yet — you can still join. Add vehicles under
                Profile → My Garage.
              </Text>
            ) : (
              vehicles.map(vehicle => {
                const checked = vehicleId === vehicle.id;
                return (
                  <Pressable
                    key={vehicle.id}
                    onPress={() => !submitting && setVehicleId(vehicle.id)}
                    disabled={submitting}
                    style={[
                      surfaces.glass,
                      styles.row,
                      checked && {
                        borderColor: colors.orange,
                        backgroundColor: 'rgba(255,107,0,0.16)',
                      },
                    ]}>
                    <View
                      style={[
                        styles.checkbox,
                        {
                          borderColor: checked ? colors.orange : theme.border,
                          backgroundColor: checked
                            ? colors.orange
                            : 'rgba(255,255,255,0.06)',
                        },
                      ]}>
                      {checked ? (
                        <Icon name="check" color={colors.white} size={14} />
                      ) : null}
                    </View>
                    <Text style={[styles.rowLabel, {color: theme.text}]}>
                      {vehicle.manufacturer} {vehicle.model}
                      {vehicle.isPrimary ? ' (Primary)' : ''}
                    </Text>
                  </Pressable>
                );
              })
            )}

            <Text style={[styles.sectionLabel, {color: theme.textMuted}]}>
              Participants
            </Text>
            <View style={styles.countRow}>
              <View style={styles.countField}>
                <Text style={[styles.hint, {color: theme.textMuted}]}>
                  Passengers
                </Text>
                <TextInput
                  value={passengersCount}
                  onChangeText={setPassengersCount}
                  keyboardType="number-pad"
                  editable={!submitting}
                  style={[
                    styles.input,
                    {color: theme.text, borderColor: theme.border},
                  ]}
                />
              </View>
              <View style={styles.countField}>
                <Text style={[styles.hint, {color: theme.textMuted}]}>
                  Children
                </Text>
                <TextInput
                  value={childrenCount}
                  onChangeText={setChildrenCount}
                  keyboardType="number-pad"
                  editable={!submitting}
                  style={[
                    styles.input,
                    {color: theme.text, borderColor: theme.border},
                  ]}
                />
              </View>
              <View style={styles.countField}>
                <Text style={[styles.hint, {color: theme.textMuted}]}>Pets</Text>
                <TextInput
                  value={petsCount}
                  onChangeText={setPetsCount}
                  keyboardType="number-pad"
                  editable={!submitting}
                  style={[
                    styles.input,
                    {color: theme.text, borderColor: theme.border},
                  ]}
                />
              </View>
            </View>

            <Text style={[styles.sectionLabel, {color: theme.textMuted}]}>
              Outing type
            </Text>
            <View style={styles.modeRow}>
              {(['day', 'camping', 'overnight'] as const).map(mode => {
                const checked = campingMode === mode;
                return (
                  <Pressable
                    key={mode}
                    onPress={() => !submitting && setCampingMode(mode)}
                    style={[
                      styles.modeChip,
                      {
                        borderColor: checked ? colors.orange : theme.border,
                        backgroundColor: checked
                          ? 'rgba(255,107,0,0.18)'
                          : 'transparent',
                      },
                    ]}>
                    <Text style={{color: theme.text, fontWeight: '600'}}>
                      {mode}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, {color: theme.textMuted}]}>
              Meeting note
            </Text>
            <TextInput
              value={meetingPointNote}
              onChangeText={setMeetingPointNote}
              editable={!submitting}
              placeholder="Optional note"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                styles.noteInput,
                {color: theme.text, borderColor: theme.border},
              ]}
            />

            <Pressable
              onPress={() => !submitting && setSafetyAccepted(v => !v)}
              style={[surfaces.glass, styles.row, safetyAccepted && styles.checkedRow]}>
              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: safetyAccepted ? colors.orange : theme.border,
                    backgroundColor: safetyAccepted
                      ? colors.orange
                      : 'rgba(255,255,255,0.06)',
                  },
                ]}>
                {safetyAccepted ? (
                  <Icon name="check" color={colors.white} size={14} />
                ) : null}
              </View>
              <Text style={[styles.rowLabel, {color: theme.text}]}>
                I accept the safety briefing requirements
              </Text>
            </Pressable>
            <Pressable
              onPress={() => !submitting && setEmergencyConfirmed(v => !v)}
              style={[
                surfaces.glass,
                styles.row,
                emergencyConfirmed && styles.checkedRow,
              ]}>
              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: emergencyConfirmed
                      ? colors.orange
                      : theme.border,
                    backgroundColor: emergencyConfirmed
                      ? colors.orange
                      : 'rgba(255,255,255,0.06)',
                  },
                ]}>
                {emergencyConfirmed ? (
                  <Icon name="check" color={colors.white} size={14} />
                ) : null}
              </View>
              <Text style={[styles.rowLabel, {color: theme.text}]}>
                Emergency contact on my profile is current
              </Text>
            </Pressable>

            <Text style={[styles.sectionLabel, {color: theme.textMuted}]}>
              Vehicle readiness (optional)
            </Text>
            {items.map(item => {
              const checked = selected.has(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => toggle(item.id)}
                  disabled={submitting}
                  style={[
                    surfaces.glass,
                    styles.row,
                    checked && {
                      borderColor: colors.orange,
                      backgroundColor: 'rgba(255,107,0,0.16)',
                    },
                  ]}>
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: checked ? colors.orange : theme.border,
                        backgroundColor: checked
                          ? colors.orange
                          : 'rgba(255,255,255,0.06)',
                      },
                    ]}>
                    {checked ? (
                      <Icon name="check" color={colors.white} size={14} />
                    ) : null}
                  </View>
                  <Text style={[styles.rowLabel, {color: theme.text}]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View
          style={[
            styles.footer,
            {borderTopColor: theme.border, backgroundColor: theme.bg},
          ]}>
          <Text style={[styles.counter, {color: theme.textMuted}]}>
            {counterLabel}
          </Text>
          <Button
            label={submitting ? 'Joining…' : 'Continue'}
            onPress={() =>
              onContinue({
                requirementIds: Array.from(selected),
                vehicleId,
                passengersCount: parseCount(passengersCount),
                childrenCount: parseCount(childrenCount),
                petsCount: parseCount(petsCount),
                campingMode,
                meetingPointNote: meetingPointNote.trim() || null,
                safetyAccepted,
                emergencyConfirmed,
              })
            }
            loading={submitting}
            disabled={!canContinue || submitting}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlayHeavy,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '92%',
    paddingTop: spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 999,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerCopy: {flex: 1},
  eyebrow: {
    ...typography.caption,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    ...typography.title,
    fontSize: 20,
    marginTop: spacing.xs,
  },
  subtitle: {
    ...typography.caption,
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  list: {flexGrow: 0},
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  sectionLabel: {
    ...typography.label,
    marginTop: spacing.sm,
  },
  hint: {
    ...typography.caption,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  checkedRow: {
    borderColor: colors.orange,
    backgroundColor: 'rgba(255,107,0,0.16)',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    ...typography.body,
    flex: 1,
    fontSize: 15,
  },
  countRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  countField: {
    flex: 1,
    gap: 4,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontSize: 15,
  },
  noteInput: {
    minHeight: 44,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modeChip: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    textTransform: 'capitalize',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  counter: {
    ...typography.caption,
    letterSpacing: 1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  loadingBox: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.caption,
    textAlign: 'center',
  },
});
