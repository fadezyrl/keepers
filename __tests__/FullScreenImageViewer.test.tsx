import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {FullScreenImageViewer} from '../src/components/FullScreenImageViewer';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 12, right: 0, bottom: 0, left: 0}),
}));

describe('FullScreenImageViewer', () => {
  it('renders nothing without a uri', () => {
    let tree: ReactTestRenderer.ReactTestRenderer | undefined;
    ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(
        <FullScreenImageViewer uri={null} visible onClose={() => undefined} />,
      );
    });
    expect(tree!.toJSON()).toBeNull();
  });

  it('renders modal content when visible with a uri', () => {
    let tree: ReactTestRenderer.ReactTestRenderer | undefined;
    ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(
        <FullScreenImageViewer
          uri="https://cdn.example/photo.jpg"
          visible
          onClose={() => undefined}
        />,
      );
    });
    const json = JSON.stringify(tree!.toJSON());
    expect(json).toContain('Close image');
    expect(json).toContain('Full screen chat image');
  });

  it('exposes a close control that invokes onClose', () => {
    const onClose = jest.fn();
    let tree: ReactTestRenderer.ReactTestRenderer | undefined;
    ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(
        <FullScreenImageViewer
          uri="https://cdn.example/photo.jpg"
          visible
          onClose={onClose}
        />,
      );
    });
    const close = tree!.root.findByProps({accessibilityLabel: 'Close image'});
    ReactTestRenderer.act(() => {
      close.props.onPress();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
