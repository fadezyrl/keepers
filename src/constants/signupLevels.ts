/**
 * Driving levels selectable at signup — official hierarchy ranks 1–15.
 * Excludes Pre-Marshall, Marshall, and higher (club-role progression only).
 */
export type SignupLevelOption = {
  code: string;
  label: string;
  rankGroup: string;
};

export const SIGNUP_LEVEL_OPTIONS: SignupLevelOption[] = [
  {code: 'junior_1', label: 'Junior 1', rankGroup: 'junior'},
  {code: 'junior_2', label: 'Junior 2', rankGroup: 'junior'},
  {code: 'junior_3', label: 'Junior 3', rankGroup: 'junior'},
  {code: 'intermediate_1', label: 'Intermediate 1', rankGroup: 'intermediate'},
  {code: 'intermediate_2', label: 'Intermediate 2', rankGroup: 'intermediate'},
  {code: 'intermediate_3', label: 'Intermediate 3', rankGroup: 'intermediate'},
  {
    code: 'intermediate_plus_1',
    label: 'Intermediate+ 1',
    rankGroup: 'intermediate_plus',
  },
  {
    code: 'intermediate_plus_2',
    label: 'Intermediate+ 2',
    rankGroup: 'intermediate_plus',
  },
  {
    code: 'intermediate_plus_3',
    label: 'Intermediate+ 3',
    rankGroup: 'intermediate_plus',
  },
  {code: 'advanced_1', label: 'Advanced 1', rankGroup: 'advanced'},
  {code: 'advanced_2', label: 'Advanced 2', rankGroup: 'advanced'},
  {code: 'advanced_3', label: 'Advanced 3', rankGroup: 'advanced'},
  {
    code: 'advanced_plus_1',
    label: 'Advanced+ 1',
    rankGroup: 'advanced_plus',
  },
  {
    code: 'advanced_plus_2',
    label: 'Advanced+ 2',
    rankGroup: 'advanced_plus',
  },
  {
    code: 'advanced_plus_3',
    label: 'Advanced+ 3',
    rankGroup: 'advanced_plus',
  },
];

const SIGNUP_LEVEL_CODE_SET = new Set(
  SIGNUP_LEVEL_OPTIONS.map(option => option.code),
);

export function isSignupAllowedLevelCode(code?: string | null): boolean {
  if (!code) return false;
  return SIGNUP_LEVEL_CODE_SET.has(String(code).trim().toLowerCase());
}

export function signupLevelLabel(code?: string | null): string | null {
  if (!code) return null;
  const found = SIGNUP_LEVEL_OPTIONS.find(
    option => option.code === String(code).trim().toLowerCase(),
  );
  return found?.label || null;
}
