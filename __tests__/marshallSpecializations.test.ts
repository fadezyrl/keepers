import {
  mapSpecialization,
  specializationAccent,
  specializationIcon,
} from '../src/utils/marshallSpecializations';

describe('marshallSpecializations', () => {
  it('maps API rows and keeps multi-select codes distinct', () => {
    const desert = mapSpecialization({
      code: 'desert',
      name: 'Desert Marshall',
      iconKey: 'sun',
      accentToken: 'dune',
    });
    const mountain = mapSpecialization({
      code: 'mountain',
      name: 'Mountain Marshall',
      icon_key: 'mountain',
      accent_token: 'slate',
    });
    expect(desert?.code).toBe('desert');
    expect(mountain?.accentToken).toBe('slate');
    expect(specializationIcon(desert?.iconKey)).toBe('star');
    expect(specializationAccent('dune').fg).toBe('#8a6228');
  });

  it('rejects empty rows', () => {
    expect(mapSpecialization(null)).toBeNull();
    expect(mapSpecialization({})).toBeNull();
  });
});
