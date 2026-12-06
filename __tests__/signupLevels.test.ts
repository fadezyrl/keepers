import {
  isSignupAllowedLevelCode,
  SIGNUP_LEVEL_OPTIONS,
  signupLevelLabel,
} from '../src/constants/signupLevels';
import {validateSignup} from '../src/utils/validation';

describe('signup levels', () => {
  it('exposes exactly the 15 official levels below Pre-Marshall', () => {
    expect(SIGNUP_LEVEL_OPTIONS).toHaveLength(15);
    expect(SIGNUP_LEVEL_OPTIONS[0].code).toBe('junior_1');
    expect(SIGNUP_LEVEL_OPTIONS[14].code).toBe('advanced_plus_3');
    expect(
      SIGNUP_LEVEL_OPTIONS.some(option => option.code.startsWith('pre_marshall')),
    ).toBe(false);
    expect(
      SIGNUP_LEVEL_OPTIONS.some(option => option.code.startsWith('marshall')),
    ).toBe(false);
  });

  it('rejects Pre-Marshall and Marshall codes', () => {
    expect(isSignupAllowedLevelCode('advanced_plus_3')).toBe(true);
    expect(isSignupAllowedLevelCode('pre_marshall_1')).toBe(false);
    expect(isSignupAllowedLevelCode('marshall_1')).toBe(false);
    expect(signupLevelLabel('junior_2')).toBe('Junior 2');
  });

  it('requires Your Level during signup validation', () => {
    const base = {
      firstName: 'Alex',
      lastName: 'Keeper',
      email: 'alex@example.com',
      phone: '+971500000000',
      password: 'password1',
      confirmPassword: 'password1',
    };
    expect(validateSignup(base).membershipLevelCode).toBe(
      'Your Level is required',
    );
    expect(
      validateSignup({
        ...base,
        membershipLevelCode: 'marshall_1',
        isAllowedMembershipLevel: isSignupAllowedLevelCode,
      }).membershipLevelCode,
    ).toBe('Choose a driving level below Pre-Marshall');
    expect(
      validateSignup({
        ...base,
        membershipLevelCode: 'intermediate_1',
        isAllowedMembershipLevel: isSignupAllowedLevelCode,
      }).membershipLevelCode,
    ).toBeUndefined();
  });
});
