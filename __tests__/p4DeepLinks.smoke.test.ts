import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '..');

describe('P4 / P3 deep link wiring for client demo', () => {
  it('registers community marketplace passport adventure routes in linking config', () => {
    const linking = fs.readFileSync(
      path.join(root, 'src/config/linking.ts'),
      'utf8',
    );
    expect(linking).toMatch(/Community:\s*'community'/);
    expect(linking).toMatch(/AdventurePassport:\s*'passport'/);
    expect(linking).toMatch(/RewardsHub:\s*'rewards'/);
    expect(linking).toMatch(/MarketplaceHome:\s*'marketplace'/);
    expect(linking).toMatch(/LiveConvoy:\s*'adventure\/convoy\/:tripId'/);
    expect(linking).toMatch(/RecoveryAssist:\s*'adventure\/recovery'/);
  });

  it('routes P4 notification types in navigationFromPush', () => {
    const nav = fs.readFileSync(
      path.join(root, 'src/notifications/navigationFromPush.ts'),
      'utf8',
    );
    expect(nav).toMatch(/kind === 'community'/);
    expect(nav).toMatch(/kind === 'academy'/);
    expect(nav).toMatch(/kind === 'rewards'/);
    expect(nav).toMatch(/kind === 'marketplace'/);
    expect(nav).toMatch(/navigate\('Main',\s*\{\s*screen:\s*'Community'\s*\}\)/);
    expect(nav).toMatch(/navigate\('AdventurePassport'/);
  });
});
