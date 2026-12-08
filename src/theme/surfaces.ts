import {ViewStyle} from 'react-native';
import {colors} from './colors';
import {radii, shadows} from './spacing';

/** Vision 2030 shared surface recipes — reuse across screens. */
export const surfaces = {
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
    backgroundColor: colors.charcoal,
  } as ViewStyle,
  cardLg: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
    backgroundColor: colors.charcoal,
    ...shadows.card,
  } as ViewStyle,
  panel: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.charcoal,
  } as ViewStyle,
  /** Semi-opaque modular glass panel for settings/lists/HUD. */
  glass: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(30,30,30,0.88)',
    overflow: 'hidden',
  } as ViewStyle,
  glassPanel: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(30,30,30,0.92)',
    overflow: 'hidden',
    ...shadows.card,
  } as ViewStyle,
  sheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.charcoal,
  } as ViewStyle,
  media: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  } as ViewStyle,
  /** Floating chrome (tab bar / header icon wells). */
  chrome: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(18,18,18,0.82)',
    ...shadows.float,
  } as ViewStyle,
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
} as const;
