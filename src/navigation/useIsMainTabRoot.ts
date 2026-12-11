import {useNavigation} from '@react-navigation/native';

/**
 * True when the focused navigator is the bottom-tab shell (not a root-stack push).
 */
export function useIsMainTabRoot(): boolean {
  const navigation = useNavigation();
  const state = navigation.getState?.();
  const names = state?.routeNames;
  return (
    Array.isArray(names) &&
    names.includes('Home') &&
    names.includes('Profile') &&
    names.includes('Explore')
  );
}
