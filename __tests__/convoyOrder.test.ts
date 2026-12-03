import {isCurrentMember, moveDriver, roleLabel} from '../src/utils/convoyOrder';

describe('convoyOrder', () => {
  it('reorders drivers without mutating source', () => {
    const source = ['a', 'b', 'c'];
    const next = moveDriver(source, 0, 2);
    expect(source).toEqual(['a', 'b', 'c']);
    expect(next).toEqual(['b', 'c', 'a']);
  });

  it('ignores invalid reorder indexes', () => {
    expect(moveDriver(['a', 'b'], -1, 1)).toEqual(['a', 'b']);
    expect(moveDriver(['a', 'b'], 0, 0)).toEqual(['a', 'b']);
  });

  it('builds role labels', () => {
    expect(roleLabel('leader')).toBe('Leader');
    expect(roleLabel('support')).toBe('Support');
    expect(roleLabel('driver', 3)).toBe('Driver 3');
  });

  it('identifies the current member', () => {
    expect(
      isCurrentMember(
        {
          position: 1,
          role: 'driver',
          member: {id: 'u1', name: 'A'},
        },
        'u1',
      ),
    ).toBe(true);
    expect(
      isCurrentMember(
        {
          position: 1,
          role: 'driver',
          member: {id: 'u1', name: 'A'},
        },
        'u2',
      ),
    ).toBe(false);
  });
});
