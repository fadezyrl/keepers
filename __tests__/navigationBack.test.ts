import {CommonActions} from '@react-navigation/native';
import {linkingConfig} from '../src/config/linking';
import {
  ensureLinkingBackStack,
  goBackSafely,
  parentsFor,
  shouldExitOnTabBack,
  type LinkingState,
} from '../src/navigation/backNavigation';
import {
  modalScreenOptions,
  rootStackScreenOptions,
} from '../src/navigation/stackOptions';

function names(state: LinkingState | undefined) {
  return state?.routes.map(route => route.name);
}

describe('goBackSafely', () => {
  test('pops when the screen was pushed', () => {
    const goBack = jest.fn();
    const dispatch = jest.fn();
    const result = goBackSafely(
      {canGoBack: () => true, goBack, dispatch},
      parentsFor('TripDetails'),
    );
    expect(result).toBe('pop');
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('resets to the logical parent when a deep link has no history', () => {
    const dispatch = jest.fn();
    const result = goBackSafely(
      {canGoBack: () => false, goBack: jest.fn(), dispatch},
      parentsFor('ChatThread'),
    );
    expect(result).toBe('reset');
    expect(dispatch).toHaveBeenCalledWith(
      CommonActions.reset({
        index: 1,
        routes: [
          {name: 'Main', state: {routes: [{name: 'Home'}]}},
          {name: 'ChatInbox'},
        ],
      }),
    );
  });

  test('does not finish the app when there is nowhere to go', () => {
    const result = goBackSafely({canGoBack: () => false, goBack: jest.fn()});
    expect(result).toBe('none');
  });
});

describe('ensureLinkingBackStack', () => {
  test('places trips list and explore under a trip deep link', () => {
    const state = ensureLinkingBackStack({
      routes: [{name: 'TripDetails', params: {tripId: 'trip-1'}}],
    });
    expect(names(state)).toEqual(['Main', 'Trips', 'TripDetails']);
    expect(state.index).toBe(2);
    expect(state.routes[0].state?.routes[0].name).toBe('Explore');
    expect(state.routes[2].params).toEqual({tripId: 'trip-1'});
  });

  test('inserts the inbox under a chat thread without duplicating home', () => {
    const state = ensureLinkingBackStack({
      routes: [
        {name: 'Main', state: {routes: [{name: 'Home'}]}},
        {name: 'ChatThread', params: {conversationId: 'c1'}},
      ],
    });
    expect(names(state)).toEqual(['Main', 'ChatInbox', 'ChatThread']);
  });

  test('opens a member link from the Community tab', () => {
    const state = ensureLinkingBackStack({
      routes: [
        {name: 'Main'},
        {name: 'MemberProfile', params: {memberId: 'm1'}},
      ],
    });
    expect(names(state)).toEqual(['Main', 'MembersDirectory', 'MemberProfile']);
    expect(state.routes[0].state?.routes[0].name).toBe('Community');
  });

  test('keeps an explicit tab chosen by the path', () => {
    const state = ensureLinkingBackStack({
      routes: [
        {
          name: 'Main',
          path: 'community',
          state: {routes: [{name: 'Community', path: 'community'}]},
        },
        {name: 'MemberProfile', params: {memberId: 'm1'}},
      ],
    });
    expect(state.routes[0].state?.routes[0].name).toBe('Community');
  });

  test('leaves the home tab without an extra back target', () => {
    const state = ensureLinkingBackStack({
      routes: [
        {
          name: 'Main',
          state: {routes: [{name: 'Home'}]},
        },
      ],
    });
    expect(names(state)).toEqual(['Main']);
    expect(parentsFor('Home')).toBeUndefined();
    expect(parentsFor('Profile')).toBeUndefined();
  });

  test('registration confirm returns through the trip that was booked', () => {
    const parents = parentsFor('RegistrationConfirm', {tripId: 'trip-9'});
    expect(parents?.map(route => route.name)).toEqual([
      'Main',
      'Trips',
      'TripDetails',
    ]);
    expect(parents?.[2].params).toEqual({tripId: 'trip-9'});
  });

  test('RateMember returns through DriveParticipants when tripId is known', () => {
    const parents = parentsFor('RateMember', {tripId: 'trip-3'});
    expect(parents?.map(route => route.name)).toEqual([
      'Main',
      'MarshallHub',
      'DriveParticipants',
    ]);
    expect(parents?.[2].params).toEqual({tripId: 'trip-3'});
  });
});

describe('shouldExitOnTabBack', () => {
  test('first press does not exit', () => {
    const result = shouldExitOnTabBack(null, 1000);
    expect(result.exit).toBe(false);
    expect(result.nextLastPressAt).toBe(1000);
  });

  test('second press within the window exits', () => {
    const result = shouldExitOnTabBack(1000, 1500);
    expect(result.exit).toBe(true);
  });

  test('second press after the window resets', () => {
    const result = shouldExitOnTabBack(1000, 3500);
    expect(result.exit).toBe(false);
    expect(result.nextLastPressAt).toBe(3500);
  });
});

describe('linkingConfig', () => {
  test('builds a back stack for trip, chat, and progress links', () => {
    const options = linkingConfig.config;
    const trip = linkingConfig.getStateFromPath?.(
      'trips/11111111-1111-4111-8111-111111111111',
      options,
    );
    const chat = linkingConfig.getStateFromPath?.('chat/conv-1', options);
    const progress = linkingConfig.getStateFromPath?.(
      'progress/trips/trip-2',
      options,
    );
    const home = linkingConfig.getStateFromPath?.('home', options);

    expect(names(trip as LinkingState)).toEqual([
      'Main',
      'Trips',
      'TripDetails',
    ]);
    expect(names(chat as LinkingState)).toEqual([
      'Main',
      'ChatInbox',
      'ChatThread',
    ]);
    expect(names(progress as LinkingState)).toEqual([
      'Main',
      'MyProgress',
      'MyTripPerformance',
    ]);
    expect(names(home as LinkingState)).toEqual(['Main']);
  });
});

describe('stack screen options', () => {
  test('uses the platform push transition so swipe-back and Android back work', () => {
    expect(rootStackScreenOptions).toMatchObject({
      headerShown: false,
      animation: 'default',
      gestureEnabled: true,
      gestureDirection: 'horizontal',
    });
  });

  test('gallery is a modal dismissed downward, without a second back arrow', () => {
    expect(modalScreenOptions).toMatchObject({
      headerShown: false,
      presentation: 'fullScreenModal',
      animation: 'slide_from_bottom',
      gestureEnabled: true,
      gestureDirection: 'vertical',
    });
  });
});
