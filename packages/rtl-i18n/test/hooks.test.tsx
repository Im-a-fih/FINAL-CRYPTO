import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDeviceCapabilities, useMediaQuery, useMounted } from '../src/index.js';

type Listener = (event: { matches: boolean }) => void;

function installMatchMedia(queries: Record<string, boolean>) {
  const listeners = new Map<string, Set<Listener>>();
  const remove = vi.fn((query: string, listener: Listener) => {
    listeners.get(query)?.delete(listener);
  });
  window.matchMedia = vi.fn((query: string) => ({
    get matches() { return queries[query] ?? false; },
    media: query,
    onchange: null,
    addEventListener: (_: 'change', listener: Listener) => {
      if (!listeners.has(query)) listeners.set(query, new Set());
      listeners.get(query)!.add(listener);
    },
    removeEventListener: (_: 'change', listener: Listener) => remove(query, listener),
    addListener: (listener: Listener) => {
      if (!listeners.has(query)) listeners.set(query, new Set());
      listeners.get(query)!.add(listener);
    },
    removeListener: (listener: Listener) => remove(query, listener),
    dispatchEvent: () => true,
  })) as unknown as typeof window.matchMedia;

  return {
    update(query: string, matches: boolean) {
      queries[query] = matches;
      for (const listener of listeners.get(query) ?? []) listener({ matches });
    },
    remove,
    listeners,
  };
}

function MountProbe() {
  return <span data-testid="mounted">{String(useMounted())}</span>;
}

function CapabilitiesProbe() {
  const cap = useDeviceCapabilities();
  return (
    <span data-testid="cap">
      {`${cap.mobile}/${cap.reducedMotion}/${cap.finePointer}`}
    </span>
  );
}

describe('useMounted', () => {
  it('is false during server rendering and true after client mount', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    expect(renderToStaticMarkup(<MountProbe />)).toContain('>false<');
    render(<MountProbe />);
    expect(screen.getByTestId('mounted').textContent).toBe('true');
  });
});

describe('useMediaQuery / useDeviceCapabilities', () => {
  it('reacts to media query changes and removes listeners on unmount', () => {
    const mq = installMatchMedia({
      '(max-width: 767px)': false,
      '(prefers-reduced-motion: reduce)': false,
      '(hover: hover) and (pointer: fine)': true,
    });
    const { unmount } = render(<CapabilitiesProbe />);
    expect(screen.getByTestId('cap').textContent).toBe('false/false/true');

    act(() => mq.update('(max-width: 767px)', true));
    act(() => mq.update('(prefers-reduced-motion: reduce)', true));
    expect(screen.getByTestId('cap').textContent).toBe('true/true/true');

    expect(mq.remove).not.toHaveBeenCalled();
    unmount();
    expect(mq.remove).toHaveBeenCalledTimes(3);
  });

  it('supports legacy matchMedia implementations without addEventListener', () => {
    const legacyListeners = new Map<string, Set<Listener>>();
    const removeListener = vi.fn((query: string, listener: Listener) => {
      legacyListeners.get(query)?.delete(listener);
    });
    window.matchMedia = ((query: string) => ({
      matches: query === '(min-width: 1024px)',
      media: query,
      addListener: (listener: Listener) => {
        if (!legacyListeners.has(query)) legacyListeners.set(query, new Set());
        legacyListeners.get(query)!.add(listener);
      },
      removeListener,
    })) as unknown as typeof window.matchMedia;

    function QueryProbe() {
      return <span data-testid="query">{String(useMediaQuery('(min-width: 1024px)'))}</span>;
    }
    const { unmount } = render(<QueryProbe />);
    expect(screen.getByTestId('query').textContent).toBe('true');
    unmount();
    expect(removeListener).toHaveBeenCalledOnce();
  });
});
