import React, {useEffect, useState} from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showAlert, showToast} from '../../alerts';
import {
  BackHeader,
  BusyOverlay,
  Button,
  ImagePickerSheet,
  Input,
  Screen,
} from '../../components';
import {
  createVehicleRequest,
  fetchMyVehicles,
  updateVehicleRequest,
  uploadMediaRequest,
} from '../../api/keepersApi';
import {RootStackParamList} from '../../navigation/types';
import {spacing, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'GarageVehicleForm'>;

export function GarageVehicleFormScreen({navigation, route}: Props) {
  const theme = useThemeColors();
  const vehicleId = route.params?.vehicleId;
  const editing = Boolean(vehicleId);

  const [manufacturer, setManufacturer] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [vin, setVin] = useState('');
  const [color, setColor] = useState('');
  const [driveType, setDriveType] = useState('');
  const [tireSize, setTireSize] = useState('');
  const [recoveryGear, setRecoveryGear] = useState('');
  const [modifications, setModifications] = useState('');
  const [notes, setNotes] = useState('');
  const [image, setImage] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!vehicleId) return;
    let cancelled = false;
    void fetchMyVehicles()
      .then(rows => {
        const row = rows.find(v => v.id === vehicleId);
        if (!row || cancelled) return;
        setManufacturer(row.manufacturer);
        setModel(row.model);
        setYear(row.year || '');
        setVin(row.vin || '');
        setColor(row.color || '');
        setDriveType(row.driveType || '');
        setTireSize(row.tireSize || '');
        setRecoveryGear(row.recoveryGear || '');
        setModifications(row.modifications || '');
        setNotes(row.notes || '');
        setImage(row.image || '');
        setIsPrimary(row.isPrimary);
      })
      .catch(err => {
        if (!cancelled) {
          showAlert({
            type: 'error',
            title: 'Unable to load vehicle',
            message: err instanceof Error ? err.message : 'Please try again.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [vehicleId]);

  const onSave = async () => {
    if (!manufacturer.trim() || !model.trim()) {
      showAlert({
        type: 'warning',
        title: 'Missing details',
        message: 'Manufacturer and model are required.',
      });
      return;
    }
    setBusy(true);
    try {
      const payload = {
        manufacturer: manufacturer.trim(),
        model: model.trim(),
        year: year.trim() || null,
        vin: vin.trim() || null,
        color: color.trim() || null,
        driveType: driveType.trim().toLowerCase() || null,
        tireSize: tireSize.trim() || null,
        recoveryGear: recoveryGear.trim() || null,
        modifications: modifications.trim() || null,
        notes: notes.trim() || null,
        image: image || null,
        isPrimary,
      };
      if (editing && vehicleId) {
        await updateVehicleRequest(vehicleId, payload);
      } else {
        await createVehicleRequest(payload);
      }
      showToast({
        type: 'success',
        message: editing ? 'Vehicle updated' : 'Vehicle added',
      });
      navigation.goBack();
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Save failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const onPickImage = async (file: {
    uri: string;
    name: string;
    type: string;
  }) => {
    setUploading(true);
    setPickerOpen(false);
    try {
      const uploaded = await uploadMediaRequest(file, 'vehicles');
      setImage(uploaded.publicUrl);
      showToast({type: 'success', message: 'Photo uploaded'});
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Upload failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>My Garage</Text>
      <Text style={[styles.title, {color: theme.text}]}>
        {editing ? 'Edit vehicle' : 'Add vehicle'}
      </Text>

      <Input
        label="Manufacturer"
        value={manufacturer}
        onChangeText={setManufacturer}
        placeholder="Jeep"
        required
      />
      <Input
        label="Model"
        value={model}
        onChangeText={setModel}
        placeholder="Wrangler"
        required
      />
      <Input
        label="Year"
        value={year}
        onChangeText={setYear}
        placeholder="2022"
        keyboardType="number-pad"
      />
      <Input
        label="VIN (private)"
        value={vin}
        onChangeText={setVin}
        placeholder="Optional"
        autoCapitalize="characters"
      />
      <Input
        label="Color"
        value={color}
        onChangeText={setColor}
        placeholder="Optional"
      />
      <Input
        label="Drive type"
        value={driveType}
        onChangeText={setDriveType}
        placeholder="4wd / awd / rwd / fwd"
        autoCapitalize="none"
      />
      <Input
        label="Tire size"
        value={tireSize}
        onChangeText={setTireSize}
        placeholder="Optional"
      />
      <Input
        label="Recovery gear"
        value={recoveryGear}
        onChangeText={setRecoveryGear}
        placeholder="Winch, boards, straps…"
        multiline
      />
      <Input
        label="Modifications"
        value={modifications}
        onChangeText={setModifications}
        placeholder="Lift, snorkel…"
        multiline
      />
      <Input
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Optional notes"
        multiline
      />

      <View style={styles.primaryRow}>
        <Text style={[styles.primaryLabel, {color: theme.text}]}>
          Primary vehicle
        </Text>
        <Switch
          value={isPrimary}
          onValueChange={setIsPrimary}
          trackColor={{false: '#333', true: 'rgba(255,107,0,0.55)'}}
          thumbColor={isPrimary ? '#FF6B00' : '#f4f3f4'}
        />
      </View>

      <Button
        label={image ? 'Change photo' : 'Add photo'}
        variant="secondary"
        onPress={() => setPickerOpen(true)}
        style={styles.photoBtn}
      />
      {image ? (
        <Text style={[styles.imageHint, {color: theme.textMuted}]}>
          Photo attached
        </Text>
      ) : null}

      <Button label="Save vehicle" onPress={onSave} style={styles.saveBtn} />

      <ImagePickerSheet
        visible={pickerOpen}
        title="Vehicle photo"
        onSelect={onPickImage}
        onClose={() => setPickerOpen(false)}
        uploading={uploading}
      />
      <BusyOverlay visible={busy || uploading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  title: {
    ...typography.hero,
    fontSize: 28,
    marginBottom: spacing.md,
  },
  primaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: spacing.md,
  },
  primaryLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  photoBtn: {
    marginBottom: spacing.sm,
  },
  imageHint: {
    ...typography.caption,
    marginBottom: spacing.md,
  },
  saveBtn: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
