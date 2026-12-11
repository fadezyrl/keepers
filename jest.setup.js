/* eslint-env jest */

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const {View} = require('react-native');
  const makeGesture = () => {
    const gesture = {};
    const chain = () => gesture;
    [
      'onBegin',
      'onStart',
      'onUpdate',
      'onEnd',
      'onFinalize',
      'onChange',
      'numberOfTaps',
      'maxDuration',
      'minPointers',
      'maxPointers',
      'averageTouches',
      'enabled',
      'withRef',
    ].forEach(key => {
      gesture[key] = chain;
    });
    return gesture;
  };
  return {
    GestureHandlerRootView: ({children, ...props}) =>
      React.createElement(View, props, children),
    GestureDetector: ({children, ...props}) =>
      React.createElement(View, props, children),
    Gesture: {
      Tap: () => makeGesture(),
      Pinch: () => makeGesture(),
      Pan: () => makeGesture(),
      Simultaneous: (...gestures) => gestures[0] || makeGesture(),
      Exclusive: (...gestures) => gestures[0] || makeGesture(),
      Race: (...gestures) => gestures[0] || makeGesture(),
    },
    Swipeable: View,
    DrawerLayout: View,
    State: {},
    PanGestureHandler: View,
    BaseButton: View,
    RectButton: View,
    BorderlessButton: View,
    Directions: {},
  };
});

jest.mock('react-native-worklets', () => ({
  __esModule: true,
  createSerializable: v => v,
  isWorkletFunction: () => false,
  runOnJS: fn => fn,
  runOnUI: fn => fn,
  shareableMappingCache: new Map(),
}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const RN = require('react-native');
  const Animated = {
    View: RN.View,
    Text: RN.Text,
    Image: RN.Image,
    ScrollView: RN.ScrollView,
    FlatList: RN.FlatList,
    createAnimatedComponent: Component => Component,
    call: () => {},
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: initial => ({value: initial}),
    useAnimatedStyle: factory => {
      try {
        return factory();
      } catch {
        return {};
      }
    },
    useAnimatedProps: factory => {
      try {
        return factory();
      } catch {
        return {};
      }
    },
    useDerivedValue: factory => ({
      value: typeof factory === 'function' ? factory() : factory,
    }),
    withTiming: value => value,
    withSpring: value => value,
    withDelay: (_d, value) => value,
    withSequence: (...values) => values[values.length - 1],
    withRepeat: value => value,
    cancelAnimation: () => {},
    runOnJS: fn => fn,
    runOnUI: fn => fn,
    Easing: {
      linear: t => t,
      ease: t => t,
      quad: t => t,
      cubic: t => t,
      poly: () => t => t,
      sin: t => t,
      circle: t => t,
      exp: t => t,
      elastic: () => t => t,
      back: () => t => t,
      bounce: t => t,
      bezier: () => t => t,
      in: f => f,
      out: f => f,
      inOut: f => f,
    },
    FadeIn: {},
    FadeOut: {},
    Layout: {},
    Extrapolation: {CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity'},
    interpolate: (v, _input, output) => output?.[0],
  };
});

jest.mock('react-native-video', () => 'Video');

jest.mock('react-native-compressor', () => ({
  Image: {
    compress: jest.fn(async uri => uri),
  },
  Video: {
    compress: jest.fn(async (uri, _opts, onProgress) => {
      if (typeof onProgress === 'function') onProgress(1);
      return uri;
    }),
    cancelCompression: jest.fn(),
  },
  createVideoThumbnail: jest.fn(async () => ({
    path: '/tmp/thumb.jpg',
    size: 1024,
    mime: 'image/jpeg',
    width: 320,
    height: 180,
  })),
  getFileSize: jest.fn(async () => '1024'),
  getVideoMetaData: jest.fn(async () => ({
    size: 1024,
    duration: 1,
    width: 640,
    height: 360,
    extension: 'mp4',
  })),
}));

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));

jest.mock('react-native-screens', () => ({
  enableScreens: jest.fn(),
  Screen: 'Screen',
  ScreenContainer: 'ScreenContainer',
  NativeScreen: 'NativeScreen',
  NativeScreenContainer: 'NativeScreenContainer',
}));

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    NavigationContainer: ({children}) => children,
    useNavigation: () => ({navigate: jest.fn(), goBack: jest.fn()}),
    useRoute: () => ({params: {}}),
  };
});

jest.mock('react-native-calendar-events', () => ({
  __esModule: true,
  default: {
    checkPermissions: jest.fn(async () => 'authorized'),
    requestPermissions: jest.fn(async () => 'authorized'),
    saveEvent: jest.fn(async () => 'event-id'),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    setItem: jest.fn(async (k, v) => {
      store.set(k, v);
    }),
    getItem: jest.fn(async k => (store.has(k) ? store.get(k) : null)),
    removeItem: jest.fn(async k => {
      store.delete(k);
    }),
    clear: jest.fn(async () => {
      store.clear();
    }),
    getAllKeys: jest.fn(async () => [...store.keys()]),
    multiGet: jest.fn(async keys => keys.map(k => [k, store.has(k) ? store.get(k) : null])),
    multiSet: jest.fn(async pairs => {
      pairs.forEach(([k, v]) => store.set(k, v));
    }),
    multiRemove: jest.fn(async keys => {
      keys.forEach(k => store.delete(k));
    }),
  };
});

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(async () => ({isConnected: true, isInternetReachable: true})),
}));

jest.mock('@op-engineering/op-sqlite', () => {
  const tables = new Map();
  const db = {
    execute: jest.fn(async () => ({rows: [], rowsAffected: 0})),
    executeBatch: jest.fn(async () => ({rowsAffected: 0})),
    transaction: jest.fn(async fn => fn({execute: db.execute})),
    close: jest.fn(),
    closeAsync: jest.fn(async () => undefined),
  };
  return {
    open: jest.fn(() => db),
    openAsync: jest.fn(async () => db),
    __mockDb: db,
    __tables: tables,
  };
});

jest.mock('@shopify/flash-list', () => {
  const React = require('react');
  const {FlatList} = require('react-native');
  return {
    FlashList: React.forwardRef((props, ref) =>
      React.createElement(FlatList, {...props, ref}),
    ),
  };
});

jest.mock('socket.io-client', () => {
  const handlers = {};
  const socket = {
    connected: false,
    active: true,
    auth: {},
    on: jest.fn((event, cb) => {
      handlers[event] = cb;
    }),
    once: jest.fn((event, cb) => {
      handlers[event] = cb;
    }),
    off: jest.fn(),
    emit: jest.fn((event, payload, ack) => {
      if (typeof ack === 'function') ack({ok: true});
    }),
    connect: jest.fn(() => {
      socket.connected = true;
      handlers.connect?.( );
    }),
    disconnect: jest.fn(() => {
      socket.connected = false;
    }),
    removeAllListeners: jest.fn(),
  };
  return {
    io: jest.fn(() => socket),
    __socket: socket,
    __handlers: handlers,
  };
});

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const {View} = require('react-native');
  return {
    __esModule: true,
    default: props => React.createElement(View, props),
  };
});
