'use client';

import { useEffect, useState } from 'react';
import type { DeviceCapabilities } from './types.js';

/**
 * True only after the first client commit.
 *
 * Useful for gating animation styles (for example Framer Motion derived values
 * whose float serialisation differs between server and browser) so server
 * markup and the first hydration pass are byte-for-byte identical.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

interface MediaQueryListLike {
  matches: boolean;
  addEventListener?: (type: 'change', listener: (event: { matches: boolean }) => void) => void;
  removeEventListener?: (type: 'change', listener: (event: { matches: boolean }) => void) => void;
  addListener?: (listener: (event: { matches: boolean }) => void) => void;
  removeListener?: (listener: (event: { matches: boolean }) => void) => void;
}

/**
 * Subscribe to a CSS media query with an SSR-safe default value and complete
 * listener cleanup. Supports both modern addEventListener and legacy addListener.
 */
export function useMediaQuery(query: string, defaultValue = false): boolean {
  const [matches, setMatches] = useState(defaultValue);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(query) as MediaQueryListLike;
    const update = (eventOrMedia?: { matches: boolean }) => {
      const next = eventOrMedia?.matches ?? media.matches;
      setMatches((previous) => (previous === next ? previous : next));
    };
    update();

    const add = media.addEventListener;
    const remove = media.removeEventListener;
    if (add && remove) {
      add.call(media, 'change', update);
      return () => remove.call(media, 'change', update);
    }
    const legacyAdd = media.addListener;
    const legacyRemove = media.removeListener;
    if (legacyAdd && legacyRemove) {
      legacyAdd.call(media, update);
      return () => legacyRemove.call(media, update);
    }
    return;
  }, [query]);

  return matches;
}

/**
 * Reactive, SSR-safe device capabilities derived from media queries.
 * All listeners are removed on unmount.
 */
export function useDeviceCapabilities(): DeviceCapabilities {
  const mobile = useMediaQuery('(max-width: 767px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)');
  return { mobile, reducedMotion, finePointer };
}
