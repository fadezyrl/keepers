import React, {useEffect, useMemo, useState} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showAlert} from '../../alerts';
import {fetchSignupLevels} from '../../api/keepersApi';
import {BrandLogo, BackHeader, Button, Icon, Input, Screen} from '../../components';
import {
  isSignupAllowedLevelCode,
  SIGNUP_LEVEL_OPTIONS,
  SignupLevelOption,
  signupLevelLabel,
} from '../../constants/signupLevels';
import {useApp} from '../../context/AppContext';
import {goBackSafely, parentsFor} from '../../navigation/backNavigation';
import {AuthStackParamList} from '../../navigation/types';
import {colors, spacing, typography, useThemeColors} from '../../theme';
import {FieldErrors, validateSignup} from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Signup'>;

export function SignupScreen({navigation}: Props) {
  const theme = useThemeColors();
  const {signup} = useApp();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [membershipLevelCode, setMembershipLevelCode] = useState('');
  const [levelOptions, setLevelOptions] =
    useState<SignupLevelOption[]>(SIGNUP_LEVEL_OPTIONS);
  const [levelPickerOpen, setLevelPickerOpen] = useState(false);
  const [nationality, setNationality] = useState('');
  const [gender, setGender] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [facebook, setFacebook] = useState('');
  const [instagram, setInstagram] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [showOptional, setShowOptional] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchSignupLevels();
        const remote = (data.levels || [])
          .map(level => ({
            code: level.code,
            label: level.displayName || level.name || level.code,
            rankGroup: level.rankGroup || '',
          }))
          .filter(level => isSignupAllowedLevelCode(level.code));
        if (!cancelled && remote.length > 0) {
          setLevelOptions(remote);
        }
      } catch {
        // Keep static official list if the public endpoint is unavailable.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedLevelLabel = useMemo(() => {
    if (!membershipLevelCode) return '';
    const found = levelOptions.find(option => option.code === membershipLevelCode);
    return found?.label || signupLevelLabel(membershipLevelCode) || '';
  }, [levelOptions, membershipLevelCode]);

  const clearError = (key: keyof FieldErrors) => {
    setErrors(prev => {
      if (!prev[key]) return prev;
      const next = {...prev};
      delete next[key];
      return next;
    });
  };

  const onSubmit = async () => {
    const nextErrors = validateSignup({
      firstName,
      lastName,
      email,
      phone,
      password,
      confirmPassword,
      membershipLevelCode,
      isAllowedMembershipLevel: code =>
        levelOptions.some(option => option.code === code) &&
        isSignupAllowedLevelCode(code),
    });
    setErrors(nextErrors);
    const messages = Object.values(nextErrors).filter(Boolean) as string[];
    if (messages.length) {
      showAlert({
        type: 'warning',
        title: 'Check your details',
        message: messages.join('\n'),
        buttonText: 'OK',
      });
      return;
    }
    setLoading(true);
    try {
      const hasVehicle = manufacturer.trim() || model.trim() || year.trim();
      const hasSocial = facebook.trim() || instagram.trim() || tiktok.trim();
      await signup({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        membershipLevelCode,
        nationality: nationality.trim() || undefined,
        gender: gender.trim() || undefined,
        emergencyContact: emergencyContact.trim() || undefined,
        vehicle: hasVehicle
          ? {
              manufacturer: manufacturer.trim(),
              model: model.trim(),
              year: year.trim(),
              vin: '',
              image: '',
            }
          : undefined,
        social: hasSocial
          ? {
              facebook: facebook.trim(),
              instagram: instagram.trim(),
              tiktok: tiktok.trim(),
            }
          : undefined,
      });
      showAlert({
        type: 'success',
        title: 'Application submitted',
        message:
          'Your membership request is pending Admin approval. You can sign in once an administrator activates your account.',
        buttonText: 'Go to Sign In',
        onClose: () => goBackSafely(navigation, parentsFor('Signup')),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Please try again.';
      const duplicate = /already exists|email already/i.test(message);
      showAlert({
        type: 'error',
        title: duplicate ? 'Email already registered' : 'Signup failed',
        message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll refreshable={false}>
      <BackHeader title="Sign in" />
      <View style={styles.top}>
        <BrandLogo variant="wordmark" size="md" />
        <Text style={[styles.kicker, {color: theme.textMuted}]}>
          Membership
        </Text>
        <Text style={[styles.heading, {color: theme.text}]}>
          Join the collective
        </Text>
        <Text style={[styles.sub, {color: theme.textMuted}]}>
          Create your Keepers profile to access exclusive expeditions and the
          members directory.
        </Text>
      </View>

      <Input
        label="First name"
        icon="user"
        required
        value={firstName}
        onChangeText={value => {
          setFirstName(value);
          clearError('firstName');
        }}
        error={errors.firstName}
        placeholder="First name"
      />
      <Input
        label="Last name"
        icon="user"
        required
        value={lastName}
        onChangeText={value => {
          setLastName(value);
          clearError('lastName');
        }}
        error={errors.lastName}
        placeholder="Last name"
      />
      <Input
        label="Email"
        icon="mail"
        required
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={value => {
          setEmail(value);
          clearError('email');
        }}
        error={errors.email}
        placeholder="you@domain.com"
      />
      <Input
        label="Phone"
        icon="phone"
        required
        keyboardType="phone-pad"
        value={phone}
        onChangeText={value => {
          setPhone(value);
          clearError('phone');
        }}
        error={errors.phone}
        placeholder="+971 50 000 0000"
      />
      <Input
        label="Password"
        icon="lock"
        required
        isPassword
        value={password}
        onChangeText={value => {
          setPassword(value);
          clearError('password');
        }}
        error={errors.password}
        placeholder="Min. 8 characters"
      />
      <Input
        label="Confirm password"
        icon="lock"
        required
        isPassword
        value={confirmPassword}
        onChangeText={value => {
          setConfirmPassword(value);
          clearError('confirmPassword');
        }}
        error={errors.confirmPassword}
        placeholder="Repeat password"
      />

      <Text style={[styles.fieldLabel, {color: theme.textMuted}]}>
        Your Level <Text style={styles.requiredMark}>*</Text>
      </Text>
      <Text style={[styles.levelHint, {color: theme.textMuted}]}>
        Select your current driving level. Pre-Marshall and Marshall ranks are
        earned through Keepers progression, not at signup.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Your Level"
        onPress={() => setLevelPickerOpen(true)}
        style={[
          styles.levelField,
          {
            borderColor: errors.membershipLevelCode
              ? theme.dark
                ? '#F97066'
                : '#B42318'
              : theme.border,
            backgroundColor: theme.surface,
          },
        ]}>
        <Text
          style={[
            styles.levelValue,
            {
              color: selectedLevelLabel ? theme.text : theme.textMuted,
            },
          ]}>
          {selectedLevelLabel || 'Select your level'}
        </Text>
        <Icon name="chevron-down" size={16} color={theme.textMuted} />
      </Pressable>
      {errors.membershipLevelCode ? (
        <Text
          style={[
            styles.levelError,
            {color: theme.dark ? '#F97066' : '#B42318'},
          ]}>
          {errors.membershipLevelCode}
        </Text>
      ) : null}

      <Modal
        visible={levelPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLevelPickerOpen(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLevelPickerOpen(false)}>
          <Pressable
            style={[
              styles.modalSheet,
              {backgroundColor: theme.surface, borderColor: theme.border},
            ]}
            onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, {color: theme.text}]}>
              Your Level
            </Text>
            <Text style={[styles.modalHint, {color: theme.textMuted}]}>
              Levels below Pre-Marshall only
            </Text>
            <ScrollView style={styles.modalList}>
              {levelOptions.map(option => {
                const active = option.code === membershipLevelCode;
                return (
                  <Pressable
                    key={option.code}
                    accessibilityRole="button"
                    accessibilityState={{selected: active}}
                    onPress={() => {
                      setMembershipLevelCode(option.code);
                      clearError('membershipLevelCode');
                      setLevelPickerOpen(false);
                    }}
                    style={[
                      styles.modalRow,
                      {
                        borderColor: theme.border,
                        backgroundColor: active
                          ? theme.dark
                            ? colors.black
                            : colors.black
                          : theme.bgMuted,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.modalRowLabel,
                        {
                          color: active ? colors.ivory : theme.text,
                        },
                      ]}>
                      {option.label}
                    </Text>
                    {active ? (
                      <Icon name="check" size={16} color={colors.ivory} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Button
              label="Close"
              variant="secondary"
              onPress={() => setLevelPickerOpen(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <Pressable
        onPress={() => setShowOptional(prev => !prev)}
        style={[styles.optionalToggle, {borderColor: theme.border}]}
        accessibilityRole="button"
        accessibilityState={{expanded: showOptional}}>
        <Text style={[styles.optionalLabel, {color: theme.text}]}>
          Optional profile details
        </Text>
        <Icon
          name={showOptional ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={theme.textMuted}
        />
      </Pressable>
      <Text style={[styles.optionalHint, {color: theme.textMuted}]}>
        You can complete these later in Edit Profile.
      </Text>

      {showOptional ? (
        <View style={styles.optionalBlock}>
          <Text style={[styles.section, {color: theme.textMuted}]}>Personal</Text>
          <Input
            label="Nationality"
            value={nationality}
            onChangeText={setNationality}
            placeholder="Optional"
          />
          <Input
            label="Gender"
            value={gender}
            onChangeText={setGender}
            placeholder="Optional"
          />
          <Input
            label="Emergency contact"
            keyboardType="phone-pad"
            value={emergencyContact}
            onChangeText={setEmergencyContact}
            placeholder="Optional phone"
          />

          <Text style={[styles.section, {color: theme.textMuted}]}>Vehicle</Text>
          <Input
            label="Manufacturer"
            value={manufacturer}
            onChangeText={setManufacturer}
            placeholder="Optional"
          />
          <Input
            label="Model"
            value={model}
            onChangeText={setModel}
            placeholder="Optional"
          />
          <Input
            label="Year"
            value={year}
            onChangeText={setYear}
            placeholder="Optional"
            keyboardType="number-pad"
          />

          <Text style={[styles.section, {color: theme.textMuted}]}>Social</Text>
          <Input
            label="Facebook"
            value={facebook}
            onChangeText={setFacebook}
            icon="facebook"
            placeholder="Optional"
            autoCapitalize="none"
          />
          <Input
            label="Instagram"
            value={instagram}
            onChangeText={setInstagram}
            icon="instagram"
            placeholder="Optional"
            autoCapitalize="none"
          />
          <Input
            label="TikTok"
            value={tiktok}
            onChangeText={setTiktok}
            icon="tiktok"
            placeholder="Optional"
            autoCapitalize="none"
          />
        </View>
      ) : null}

      <Button
        label="Submit application"
        onPress={onSubmit}
        loading={loading}
        style={styles.cta}
      />

      <View style={styles.footer}>
        <Text style={[styles.footerText, {color: theme.textMuted}]}>
          Already a member?
        </Text>
        <Pressable onPress={() => goBackSafely(navigation, parentsFor('Signup'))}>
          <Text style={[styles.link, {color: theme.text}]}> Sign in</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  kicker: {
    ...typography.label,
    marginTop: spacing.xl,
  },
  heading: {
    ...typography.hero,
    marginTop: spacing.xs,
  },
  sub: {
    ...typography.subtitle,
    marginTop: spacing.sm,
  },
  fieldLabel: {
    ...typography.label,
    marginTop: spacing.sm,
  },
  requiredMark: {
    color: '#B42318',
  },
  levelHint: {
    ...typography.caption,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  levelField: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  levelValue: {
    ...typography.body,
    flex: 1,
    marginRight: spacing.sm,
  },
  levelError: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '78%',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalTitle: {
    ...typography.title,
  },
  modalHint: {
    ...typography.caption,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  modalList: {
    marginBottom: spacing.md,
  },
  modalRow: {
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalRowLabel: {
    ...typography.body,
  },
  optionalToggle: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionalLabel: {
    ...typography.label,
  },
  optionalHint: {
    ...typography.caption,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  optionalBlock: {
    marginBottom: spacing.sm,
  },
  section: {
    ...typography.label,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  cta: {
    marginTop: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  footerText: {
    ...typography.subtitle,
  },
  link: {
    ...typography.subtitle,
    fontWeight: '600',
  },
});
