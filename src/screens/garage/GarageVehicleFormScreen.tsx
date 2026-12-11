import React, {useEffect, useState} from 'react';
import {Image, Pressable, StyleSheet, Switch, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showAlert, showToast} from '../../alerts';
import {
  BackHeader,
  BusyOverlay,
  Button,
  ImagePickerSheet,
  Input,
  RemoteImage,
  Screen,
} from '../../components';
import {
  createVehicleRequest,
  fetchMyVehicles,
  updateVehicleRequest,
  uploadMediaRequest,
} from '../../api/keepersApi';
import {RootStackParamList} from '../../navigation/types';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';
import {prepareMediaForUpload} from '../../utils/mediaCompress';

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
  const [localPreviewUri, setLocalPreviewUri] = useState<string | null>(null);
  const [isPrimary, setIsPrimary] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadPhase, setUploadPhase] = useState<'idle' | 'compressing' | 'uploading'>(
    'idle',
  );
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
        setLocalPreviewUri(null);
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
    if (uploading) {
      showAlert({
        type: 'warning',
        title: 'Upload in progress',
        message: 'Wait for the photo upload to finish before saving.',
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
    fileSize?: number;
  }) => {
    setUploading(true);
    setUploadProgress(0);
    setUploadPhase('compressing');
    setPickerOpen(false);
    setLocalPreviewUri(file.uri);
    try {
      const prepared = await prepareMediaForUpload(file, progress => {
        setUploadPhase('compressing');
        setUploadProgress(Math.round(progress.percent * 0.35));
      });
      setUploadPhase('uploading');
      const uploaded = await uploadMediaRequest(
        prepared,
        'vehicles',
        progress => {
          setUploadProgress(35 + Math.round(progress.percent * 0.65));
        },
      );
      setImage(uploaded.publicUrl);
      setLocalPreviewUri(null);
      setUploadProgress(100);
      showToast({type: 'success', message: 'Photo uploaded'});
    } catch (err) {
      setLocalPreviewUri(null);
      showAlert({
        type: 'error',
        title: 'Upload failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setUploadProgress(null);
      setUploadPhase('idle');
      setUploading(false);
    }
  };

  const busyMessage =
    uploadPhase === 'compressing'
      ? 'Optimizing photo…'
      : uploadPhase === 'uploading'
        ? 'Uploading photo…'
        : busy
          ? 'Saving vehicle…'
          : 'Please wait…';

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

      <Text style={[styles.photoLabel, {color: theme.textMuted}]}>Photo</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          localPreviewUri || image
            ? 'Change vehicle photo'
            : 'Add vehicle photo'
        }
        disabled={uploading || busy}
        onPress={() => setPickerOpen(true)}
        style={[surfaces.media, styles.previewWrap]}>
        {localPreviewUri ? (
          <Image
            source={{uri: localPreviewUri}}
            style={styles.previewImage}
            resizeMode="cover"
          />
        ) : image ? (
          <RemoteImage uri={image} style={styles.previewImage} />
        ) : (
          <View style={styles.previewEmpty}>
            <Text style={[styles.previewEmptyText, {color: theme.textMuted}]}>
              Tap to add a photo
            </Text>
          </View>
        )}
      </Pressable>
      {image && !uploading ? (
        <Text style={[styles.imageHint, {color: theme.textMuted}]}>
          Photo ready — save the vehicle to keep it
        </Text>
      ) : null}
      <Button
        label={localPreviewUri || image ? 'Change photo' : 'Add photo'}
        variant="secondary"
        disabled={uploading || busy}
        onPress={() => setPickerOpen(true)}
        style={styles.photoBtn}
      />

      <Button
        label="Save vehicle"
        onPress={onSave}
        disabled={uploading || busy}
        style={styles.saveBtn}
      />

      <ImagePickerSheet
        visible={pickerOpen}
        title="Vehicle photo"
        onSelect={onPickImage}
        onClose={() => setPickerOpen(false)}
        uploading={uploading}
      />
      <BusyOverlay
        visible={busy || uploading}
        message={busyMessage}
        progress={uploading ? uploadProgress : null}
      />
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
  photoLabel: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  previewWrap: {
    width: '100%',
    height: 180,
    marginBottom: spacing.sm,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmptyText: {
    ...typography.caption,
  },
  photoBtn: {
    marginBottom: spacing.sm,
  },
  imageHint: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  saveBtn: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
