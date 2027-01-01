import { useCallback, useMemo, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** Horizontal travel before the swipe takes over from taps and scrolling. */
const ACTIVATION = 10;
/** Vertical travel that leaves the touch to scrolling. */
const SCROLL_TOLERANCE = 14;
/** How far ahead, in seconds, a flick is projected to decide where it lands. */
const PROJECTION = 0.15;

// The settings React Navigation's drawer uses: brisk, with no bounce.
const SPRING = { stiffness: 1000, damping: 500, mass: 3, overshootClamping: true } as const;

type Options = {
  width: number;
  /** Height at the bottom of the screen where swipes don't open the drawer (tab bar, composer). */
  reservedBottom: SharedValue<number>;
  screenHeight: number;
  onChange: (open: boolean) => void;
};

/**
 * A drawer that follows the finger on the UI thread. Swipe right anywhere on the page to open it,
 * left anywhere on the drawer or the remaining strip of page to close it.
 */
export function useDrawer({ width, reservedBottom, screenHeight, onChange }: Options) {
  const [open, setOpen] = useState(false);
  /** 0 closed, 1 open. */
  const progress = useSharedValue(0);
  const origin = useSharedValue(0);
  const dragging = useSharedValue(false);
  const blocked = useSharedValue(false);

  const commit = useCallback(
    (next: boolean) => {
      setOpen(next);
      onChange(next);
    },
    [onChange],
  );

  const settle = useCallback(
    (next: boolean, velocity: number) => {
      'worklet';
      progress.set(withSpring(next ? 1 : 0, { ...SPRING, velocity: velocity / width }));
      if (next !== open) scheduleOnRN(commit, next);
    },
    [commit, open, progress, width],
  );

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        // Only the useful direction activates, so the other one stays available to the content.
        .activeOffsetX(open ? -ACTIVATION : ACTIVATION)
        .failOffsetX(open ? ACTIVATION : -ACTIVATION)
        .failOffsetY([-SCROLL_TOLERANCE, SCROLL_TOLERANCE])
        .onTouchesDown((event, manager) => {
          'worklet';
          // Leaves the tab bar its own swipe, and the composer its text selection handles.
          const touch = event.allTouches[0];
          blocked.set(!open && touch !== undefined && touch.absoluteY > screenHeight - reservedBottom.get());
          if (blocked.get()) manager.fail();
        })
        .onTouchesMove((_event, manager) => {
          'worklet';
          // The web ignores a failure requested before the gesture has begun.
          if (blocked.get()) manager.fail();
        })
        .onStart((event) => {
          'worklet';
          if (blocked.get()) return;
          dragging.set(true);
          // Starts from the current position, so a moving drawer can be caught without a jump.
          origin.set(progress.get() - event.translationX / width);
        })
        .onUpdate((event) => {
          'worklet';
          if (!dragging.get()) return;
          progress.set(Math.min(Math.max(origin.get() + event.translationX / width, 0), 1));
        })
        .onEnd((event) => {
          'worklet';
          if (!dragging.get()) return;
          dragging.set(false);
          const landing = progress.get() + (event.velocityX * PROJECTION) / width;
          settle(landing > 0.5, event.velocityX);
        })
        .onFinalize(() => {
          'worklet';
          // Interrupted by the system, for example by an incoming call.
          if (!dragging.get()) return;
          dragging.set(false);
          settle(progress.get() > 0.5, 0);
        }),
    [blocked, dragging, open, origin, progress, reservedBottom, screenHeight, settle, width],
  );

  const setDrawerOpen = useCallback((next: boolean) => settle(next, 0), [settle]);

  return { open, progress, gesture, setDrawerOpen };
}
