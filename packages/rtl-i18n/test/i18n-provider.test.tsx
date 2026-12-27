import { act, render, screen, waitFor } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createI18n } from '../src/index.js';

const dictionaries = {
  en: { greeting: 'Hello', farewell: 'Goodbye' },
  fr: { greeting: 'Bonjour', farewell: 'Au revoir' },
  ar: { greeting: 'مرحبا', farewell: 'مع السلامة' },
};

const { I18nProvider, useI18n, useDirection } = createI18n({
  locales: ['en', 'fr', 'ar'],
  defaultLocale: 'en',
  dictionaries,
  numberingSystem: 'latn',
});

function Consumer() {
  const { locale, direction, t, setLocale, ready, formatNumber, formatLocale } = useI18n();
  const dir = useDirection();
  return (
    <div>
      <span data-testid="greeting">{t.greeting}</span>
      <span data-testid="locale">{locale}</span>
      <span data-testid="direction">{direction}</span>
      <span data-testid="hook-direction">{`${dir.direction}/${String(dir.isRtl)}`}</span>
      <span data-testid="ready">{String(ready)}</span>
      <span data-testid="format">{`${formatLocale} ${formatNumber(1234)}`}</span>
      <button onClick={() => setLocale('ar')}>Arabic</button>
      <button onClick={() => setLocale('fr')}>French</button>
    </div>
  );
}

describe('createI18n / I18nProvider', () => {
  it('renders identical SSR and hydrated client markup without mismatches', async () => {
    window.localStorage.setItem('rtl-i18n.locale', 'ar');
    const tree = <I18nProvider persist={false}><Consumer /></I18nProvider>;
    const ssr = renderToStaticMarkup(tree);
    expect(ssr).toContain('Hello');
    expect(ssr).toContain('>en<');
    expect(ssr).toContain('>ltr<');
    expect(ssr).toContain('>false<');

    const container = document.createElement('div');
    container.innerHTML = ssr;
    document.body.appendChild(container);
    const errors: unknown[][] = [];
    const spy = vi.spyOn(console, 'error').mockImplementation((...args) => { errors.push(args); });
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      await act(async () => { root = hydrateRoot(container, tree); });
      expect(errors).toEqual([]);
      expect(container.innerHTML).toContain('Hello');
      expect(container.innerHTML).toContain('>en<');
    } finally {
      if (root) act(() => root!.unmount());
      container.remove();
      spy.mockRestore();
    }
  });

  it('applies persisted locale after mount and syncs document attributes', async () => {
    window.localStorage.setItem('rtl-i18n.locale', 'ar');
    render(<I18nProvider><Consumer /></I18nProvider>);

    await waitFor(() => expect(screen.getByTestId('locale').textContent).toBe('ar'));
    expect(screen.getByTestId('greeting').textContent).toBe(dictionaries.ar.greeting);
    expect(screen.getByTestId('direction').textContent).toBe('rtl');
    expect(screen.getByTestId('hook-direction').textContent).toBe('rtl/true');
    expect(screen.getByTestId('ready').textContent).toBe('true');
    expect(screen.getByTestId('format').textContent).toContain('ar-u-nu-latn');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(document.documentElement.getAttribute('data-locale')).toBe('ar');
  });

  it('switches locale at runtime, persists to localStorage and notifies', async () => {
    const onLocaleChange = vi.fn();
    render(<I18nProvider onLocaleChange={onLocaleChange}><Consumer /></I18nProvider>);
    await waitFor(() => expect(screen.getByTestId('ready').textContent).toBe('true'));

    act(() => screen.getByText('Arabic').click());
    expect(screen.getByTestId('locale').textContent).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(window.localStorage.getItem('rtl-i18n.locale')).toBe('ar');
    expect(onLocaleChange).toHaveBeenCalledWith('ar');

    act(() => screen.getByText('French').click());
    expect(screen.getByTestId('locale').textContent).toBe('fr');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(window.localStorage.getItem('rtl-i18n.locale')).toBe('fr');
  });

  it('supports cookie persistence and ignores persistence when disabled', async () => {
    const { unmount } = render(<I18nProvider persist="cookie"><Consumer /></I18nProvider>);
    await waitFor(() => expect(screen.getByTestId('ready').textContent).toBe('true'));
    act(() => screen.getByText('Arabic').click());
    expect(document.cookie).toContain('rtl-i18n.locale=ar');
    expect(window.localStorage.getItem('rtl-i18n.locale')).toBeNull();
    unmount();

    render(<I18nProvider persist={false}><Consumer /></I18nProvider>);
    await waitFor(() => expect(screen.getByTestId('ready').textContent).toBe('true'));
    act(() => screen.getByText('French').click());
    expect(window.localStorage.getItem('rtl-i18n.locale')).toBeNull();
  });

  it('honours initialLocale from the server without touching document when syncDocument=false', async () => {
    render(<I18nProvider initialLocale="ar" syncDocument={false}><Consumer /></I18nProvider>);
    expect(screen.getByTestId('locale').textContent).toBe('ar');
    await waitFor(() => expect(screen.getByTestId('ready').textContent).toBe('true'));
    expect(document.documentElement.getAttribute('dir')).toBeNull();
  });

  it('restores document attributes on unmount', async () => {
    document.documentElement.setAttribute('lang', 'de');
    document.documentElement.setAttribute('dir', 'ltr');
    const { unmount } = render(<I18nProvider initialLocale="ar"><Consumer /></I18nProvider>);
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    unmount();
    expect(document.documentElement.getAttribute('lang')).toBe('de');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
  });

  it('rejects unsupported locales', async () => {
    let captured: ReturnType<typeof useI18n> | null = null;
    function Capture() {
      captured = useI18n();
      return null;
    }
    render(<I18nProvider><Capture /></I18nProvider>);
    await waitFor(() => expect(captured).not.toBeNull());
    expect(() => act(() => captured!.setLocale('xx' as 'en'))).toThrow(/unsupported locale/);
  });

  it('throws when hooks are used outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumer />)).toThrow(/useI18n must be used/);
    spy.mockRestore();
  });
});
