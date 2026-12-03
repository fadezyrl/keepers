import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showAlert} from '../../alerts';
import {BrandLogo, BackHeader, Button, Icon, Input, Screen} from '../../components';
import {useApp} from '../../context/AppContext';
import {goBackSafely, parentsFor} from '../../navigation/backNavigation';
import {AuthStackParamList} from '../../navigation/types';
import {spacing, typography, useThemeColors} from '../../theme';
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
        <BrandLogo size="sm" showTagline={false} />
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
