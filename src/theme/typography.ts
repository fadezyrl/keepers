import {TextStyle} from 'react-native';
import {colors} from './colors';

/** Vision 2030 — clean geometric hierarchy; sparse uppercase labels. */
export const typography = {
  display: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.text,
    textTransform: 'none',
  } as TextStyle,
  hero: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.text,
    textTransform: 'none',
  } as TextStyle,
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: 0,
    color: colors.text,
  } as TextStyle,
  section: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: colors.textMuted,
    textTransform: 'uppercase',
  } as TextStyle,
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    letterSpacing: 0.1,
    color: colors.textMuted,
  } as TextStyle,
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: colors.text,
  } as TextStyle,
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    letterSpacing: 0.2,
    color: colors.textMuted,
  } as TextStyle,
  label: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '600',
    letterSpacing: 1.4,
    color: colors.textMuted,
    textTransform: 'uppercase',
  } as TextStyle,
  button: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '600',
    letterSpacing: 0.2,
    textTransform: 'none',
  } as TextStyle,
};
