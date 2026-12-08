import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showAlert, showToast} from '../../alerts';
import {
  Avatar,
  BackHeader,
  BusyOverlay,
  Button,
  Icon,
  ImagePickerSheet,
  Input,
  RemoteImage,
  Screen,
} from '../../components';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {goBackSafely, parentsFor} from '../../navigation/backNavigation';
import {
  colors,
  radii,
  spacing,
  surfaces,
  typography,
  useThemeColors,
} from '../../theme';
import {uploadProfileImage} from '../../utils/mediaUpload';
import {
  normalizeSocialInput,
  validateSocialInput,
} from '../../utils/social';
import {FieldErrors, validateProfile} from '../../utils/validation';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];
const NATIONALITY_OPTIONS = [
  'Emirati',
  'Saudi',
  'Kuwaiti',
  'Bahraini',
  'Omani',
  'Qatari',
  'Indian',
  'Pakistani',
  'Filipino',
  'Egyptian',
  'Jordanian',
  'Lebanese',
  'British',
  'American',
  'Other',
];

export function EditProfileScreen({navigation}: Props) {
  const theme = useThemeColors();
  const {user, updateProfile} = useApp();
  const [form, setForm] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    phone: user.phone,
    nationality: user.nationality,
    gender: user.gender,
    emergencyContact: user.emergencyContact,
    manufacturer: user.vehicle.manufacturer,
    model: user.vehicle.model,
    year: user.vehicle.year,
    vin: user.vehicle.vin,
    instagram: user.social.instagram,
    facebook: user.social.facebook,
    tiktok: user.social.tiktok,
  });
  const customNationality = useMemo(() => {
    const current = (user.nationality || '').trim();
    if (!current) return false;
    return !NATIONALITY_OPTIONS.some(
      option => option.toLowerCase() === current.toLowerCase(),
    );
  }, [user.nationality]);
  const [nationalityMode, setNationalityMode] = useState<
    'preset' | 'other'
  >(customNationality ? 'other' : 'preset');
  const [avatar, setAvatar] = useState(user.avatar);
  const [vehicleImage, setVehicleImage] = useState(user.vehicle.image);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [vehicleOpen, setVehicleOpen] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingVehicle, setUploadingVehicle] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const set = (key: keyof typeof form, value: string) =>
    setForm(prev => ({...prev, [key]: value}));

  const onPickAvatar = async (file: {
    uri: string;
    name: string;
    type: string;
  }) => {
    if (uploadingAvatar || uploadingVehicle) return;
    setUploadingAvatar(true);
    setUploadProgress(0);
    setAvatarOpen(false);
    try {
      const url = await uploadProfileImage(file, 'avatar', p =>
        setUploadProgress(p.percent),
      );
      setAvatar(url);
      // Persist immediately so refresh / leaving the screen does not drop the photo
      await updateProfile({
        ...user,
        avatar: url,
      });
      showToast({type: 'success', message: 'Profile photo updated'});
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Upload failed',
        message:
          error instanceof Error
            ? error.message
            : 'Could not upload profile photo.',
      });
    } finally {
      setUploadProgress(null);
      setUploadingAvatar(false);
    }
  };

  const onPickVehicle = async (file: {
    uri: string;
    name: string;
    type: string;
  }) => {
    if (uploadingAvatar || uploadingVehicle) return;
    setUploadingVehicle(true);
    setUploadProgress(0);
    setVehicleOpen(false);
    try {
      const url = await uploadProfileImage(file, 'vehicle', p =>
        setUploadProgress(p.percent),
      );
      setVehicleImage(url);
      await updateProfile({
        ...user,
        avatar,
        vehicle: {
          ...user.vehicle,
          image: url,
        },
      });
      showToast({type: 'success', message: 'Vehicle photo updated'});
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Upload failed',
        message:
          error instanceof Error
            ? error.message
            : 'Could not upload vehicle photo.',
      });
    } finally {
      setUploadProgress(null);
      setUploadingVehicle(false);
    }
  };

  const busyMessage = uploadingAvatar
    ? 'Uploading profile photo…'
    : uploadingVehicle
      ? 'Uploading car image…'
      : saving
        ? 'Saving profile…'
        : 'Please wait…';
  const isBusy = uploadingAvatar || uploadingVehicle || saving;

  const onSave = async () => {
    const nextErrors = validateProfile({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone,
    });
    if (!form.username.trim()) {
      nextErrors.username = 'Username is required';
    }
    const facebookError = validateSocialInput('facebook', form.facebook);
    const instagramError = validateSocialInput('instagram', form.instagram);
    const tiktokError = validateSocialInput('tiktok', form.tiktok);
    if (facebookError) nextErrors.facebook = facebookError;
    if (instagramError) nextErrors.instagram = instagramError;
    if (tiktokError) nextErrors.tiktok = tiktokError;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        ...user,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim().replace(/^@/, ''),
        email: form.email.trim(),
        phone: form.phone.trim(),
        nationality: form.nationality.trim(),
        gender: form.gender.trim(),
        emergencyContact: form.emergencyContact.trim(),
        avatar,
        vehicle: {
          ...user.vehicle,
          manufacturer: form.manufacturer.trim(),
          model: form.model.trim(),
          year: form.year.trim(),
          vin: form.vin.trim(),
          image: vehicleImage,
        },
        social: {
          instagram: normalizeSocialInput('instagram', form.instagram),
          facebook: normalizeSocialInput('facebook', form.facebook),
          tiktok: normalizeSocialInput('tiktok', form.tiktok),
        },
      });
      showToast({
        type: 'success',
        message: 'Profile saved',
      });
      goBackSafely(navigation, parentsFor('EditProfile'));
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Could not save profile',
        message:
          error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>Profile</Text>
      <Text style={[styles.title, {color: theme.text}]}>Edit profile</Text>

      <Pressable
        onPress={() => !isBusy && setAvatarOpen(true)}
        style={styles.avatarBlock}
        disabled={isBusy}
        accessibilityRole="button"
        accessibilityLabel="Change profile photo">
        <View style={styles.avatarWrap}>
          <Avatar uri={avatar} size={96} />
          <View style={[styles.cameraBadge, {backgroundColor: colors.orange}]}>
            <Icon name="camera" size={14} color={colors.white} />
          </View>
        </View>
        <Text style={[styles.changePhoto, {color: theme.text}]}>
          {uploadingAvatar ? 'Uploading photo…' : 'Change profile photo'}
        </Text>
      </Pressable>

      <Text style={[styles.section, {color: theme.textMuted}]}>Personal</Text>
      <View style={[surfaces.glassPanel, styles.sectionPanel]}>
        <Input
          label="First name"
          value={form.firstName}
          onChangeText={v => set('firstName', v)}
          error={errors.firstName}
        />
        <Input
          label="Last name"
          value={form.lastName}
          onChangeText={v => set('lastName', v)}
          error={errors.lastName}
        />
        <Input
          label="Username"
          autoCapitalize="none"
          value={form.username}
          onChangeText={v => set('username', v)}
          error={errors.username}
        />
        <Input
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={form.email}
          onChangeText={v => set('email', v)}
          error={errors.email}
        />
        <Input
          label="Phone"
          keyboardType="phone-pad"
          value={form.phone}
          onChangeText={v => set('phone', v)}
          error={errors.phone}
        />
        <Text style={[styles.fieldLabel, {color: theme.textMuted}]}>Gender</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {GENDER_OPTIONS.map(option => {
            const active =
              form.gender.trim().toLowerCase() === option.toLowerCase();
            return (
              <Pressable
                key={option}
                onPress={() => set('gender', option)}
                style={[
                  styles.chip,
                  {
                    borderColor: active ? colors.orange : theme.border,
                    backgroundColor: active
                      ? 'rgba(255,107,0,0.18)'
                      : 'rgba(255,255,255,0.04)',
                  },
                ]}>
                <Text
                  style={[
                    styles.chipLabel,
                    {color: active ? colors.orange : theme.textMuted},
                  ]}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.fieldLabel, {color: theme.textMuted}]}>
          Nationality
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {NATIONALITY_OPTIONS.map(option => {
            const active =
              option === 'Other'
                ? nationalityMode === 'other'
                : nationalityMode === 'preset' &&
                  form.nationality.trim().toLowerCase() === option.toLowerCase();
            return (
              <Pressable
                key={option}
                onPress={() => {
                  if (option === 'Other') {
                    setNationalityMode('other');
                    if (
                      NATIONALITY_OPTIONS.some(
                        item =>
                          item !== 'Other' &&
                          item.toLowerCase() ===
                            form.nationality.trim().toLowerCase(),
                      )
                    ) {
                      set('nationality', '');
                    }
                    return;
                  }
                  setNationalityMode('preset');
                  set('nationality', option);
                }}
                style={[
                  styles.chip,
                  {
                    borderColor: active ? colors.orange : theme.border,
                    backgroundColor: active
                      ? 'rgba(255,107,0,0.18)'
                      : 'rgba(255,255,255,0.04)',
                  },
                ]}>
                <Text
                  style={[
                    styles.chipLabel,
                    {color: active ? colors.orange : theme.textMuted},
                  ]}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {nationalityMode === 'other' ? (
          <Input
            label="Nationality (custom)"
            value={form.nationality}
            onChangeText={v => set('nationality', v)}
            placeholder="Enter nationality"
          />
        ) : null}
        <Input
          label="Emergency contact"
          value={form.emergencyContact}
          onChangeText={v => set('emergencyContact', v)}
        />
      </View>

      <Text style={[styles.section, {color: theme.textMuted}]}>Security</Text>
      <Pressable
        onPress={() => navigation.navigate('ForgotPasswordModal')}
        style={[surfaces.glass, styles.linkRow]}>
        <View style={styles.linkLeft}>
          <Icon name="lock" size={16} color={theme.text} />
          <Text style={[styles.linkLabel, {color: theme.text}]}>
            Change password
          </Text>
        </View>
        <Icon name="chevron-right" size={16} color={theme.textMuted} />
      </Pressable>

      <Text style={[styles.section, {color: theme.textMuted}]}>Vehicle</Text>
      <View style={[surfaces.glassPanel, styles.sectionPanel]}>
        <Pressable
          onPress={() => !isBusy && setVehicleOpen(true)}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Change car image">
          <RemoteImage
            uri={vehicleImage}
            style={[surfaces.media, styles.vehicleImage]}
          />
          <Text
            style={[
              styles.changePhoto,
              {color: theme.text, marginBottom: spacing.md},
            ]}>
            {uploadingVehicle ? 'Uploading car image…' : 'Change car image'}
          </Text>
        </Pressable>
        <Input
          label="Manufacturer"
          value={form.manufacturer}
          onChangeText={v => set('manufacturer', v)}
        />
        <Input
          label="Model"
          value={form.model}
          onChangeText={v => set('model', v)}
        />
        <Input
          label="Year"
          value={form.year}
          onChangeText={v => set('year', v)}
        />
        <Input label="VIN" value={form.vin} onChangeText={v => set('vin', v)} />
      </View>

      <Text style={[styles.section, {color: theme.textMuted}]}>Social</Text>
      <View style={[surfaces.glassPanel, styles.sectionPanel]}>
        <Text style={[styles.socialHint, {color: theme.textMuted}]}>
          Use a profile URL or @handle. Empty fields are cleared on save.
        </Text>
        <Input
          label="Facebook"
          value={form.facebook}
          onChangeText={v => {
            set('facebook', v);
            if (errors.facebook) {
              setErrors(prev => {
                const next = {...prev};
                delete next.facebook;
                return next;
              });
            }
          }}
          icon="facebook"
          autoCapitalize="none"
          placeholder="facebook.com/you or name"
          error={errors.facebook}
        />
        <Input
          label="Instagram"
          value={form.instagram}
          onChangeText={v => {
            set('instagram', v);
            if (errors.instagram) {
              setErrors(prev => {
                const next = {...prev};
                delete next.instagram;
                return next;
              });
            }
          }}
          icon="instagram"
          autoCapitalize="none"
          placeholder="@handle or Instagram URL"
          error={errors.instagram}
        />
        <Input
          label="TikTok"
          value={form.tiktok}
          onChangeText={v => {
            set('tiktok', v);
            if (errors.tiktok) {
              setErrors(prev => {
                const next = {...prev};
                delete next.tiktok;
                return next;
              });
            }
          }}
          icon="tiktok"
          autoCapitalize="none"
          placeholder="@handle or TikTok URL"
          error={errors.tiktok}
        />
      </View>

      <View style={styles.actions}>
        <Button label="Save changes" onPress={onSave} loading={saving} />
        <Button
          label="Cancel"
          onPress={() => goBackSafely(navigation, parentsFor('EditProfile'))}
          variant="ghost"
          style={{marginTop: spacing.sm}}
        />
      </View>

      <ImagePickerSheet
        visible={avatarOpen}
        title="Profile photo"
        onSelect={onPickAvatar}
        onClose={() => setAvatarOpen(false)}
        uploading={uploadingAvatar}
      />
      <ImagePickerSheet
        visible={vehicleOpen}
        title="Car image"
        onSelect={onPickVehicle}
        onClose={() => setVehicleOpen(false)}
        uploading={uploadingVehicle}
      />
      <BusyOverlay
        visible={isBusy}
        message={busyMessage}
        progress={uploadProgress}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {...typography.label},
  title: {
    ...typography.hero,
    fontSize: 28,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  avatarBlock: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatarWrap: {
    width: 96,
    height: 96,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhoto: {
    ...typography.label,
    marginTop: spacing.sm,
  },
  section: {
    ...typography.section,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionPanel: {
    padding: spacing.md,
  },
  fieldLabel: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.md,
    paddingRight: spacing.md,
  },
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chipLabel: {...typography.label, letterSpacing: 1.1},
  socialHint: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  linkLeft: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  linkLabel: {...typography.body},
  vehicleImage: {
    width: '100%',
    height: 160,
    marginBottom: spacing.xs,
  },
  actions: {
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
  },
});
