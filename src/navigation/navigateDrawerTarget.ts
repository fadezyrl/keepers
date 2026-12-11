import {CommonActions} from '@react-navigation/native';
import {DrawerNavTarget} from './drawerDestinations';

type DispatchNav = {
  dispatch(action: ReturnType<typeof CommonActions.navigate>): void;
};

/**
 * Navigate to a drawer destination without stacking duplicate tab roots.
 */
export function navigateDrawerTarget(
  navigation: DispatchNav,
  target: DrawerNavTarget,
) {
  if (target.kind === 'tab') {
    navigation.dispatch(
      CommonActions.navigate({
        name: 'Main',
        params: {
          screen: target.tab,
          params: target.params,
        },
      }),
    );
    return;
  }

  navigation.dispatch(
    CommonActions.navigate({
      name: target.screen,
      params: target.params,
    }),
  );
}
