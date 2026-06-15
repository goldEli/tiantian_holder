import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTheme, applyTheme } from './useTheme';

function mockMatchMedia(matches = false) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('applyTheme', () => {
  beforeEach(() => mockMatchMedia(false));

  it('adds dark class for dark mode', () => {
    const root = document.createElement('html');
    applyTheme('dark', root);
    expect(root.classList.contains('dark')).toBe(true);
  });

  it('removes dark class for light mode', () => {
    const root = document.createElement('html');
    root.classList.add('dark');
    applyTheme('light', root);
    expect(root.classList.contains('dark')).toBe(false);
  });

  it('respects system preference for auto mode', () => {
    mockMatchMedia(true);
    const root = document.createElement('html');
    applyTheme('auto', root);
    expect(root.classList.contains('dark')).toBe(true);
  });
});

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    mockMatchMedia(false);
  });
  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('defaults to auto when nothing is stored', () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('auto');
    expect(localStorage.getItem('theme')).toBeNull();
  });

  it('reads stored value on mount and applies it', () => {
    localStorage.setItem('theme', 'dark');
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('cycles auto -> light -> dark -> auto and persists / clears storage', () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('auto');

    act(() => result.current.cycleTheme());
    expect(result.current.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    act(() => result.current.cycleTheme());
    expect(result.current.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    act(() => result.current.cycleTheme());
    expect(result.current.theme).toBe('auto');
    expect(localStorage.getItem('theme')).toBeNull();
  });

  it('ignores invalid stored values and falls back to auto', () => {
    localStorage.setItem('theme', 'sepia');
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('auto');
  });

  it('setTheme directly sets the theme', () => {
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setTheme('dark'));
    expect(result.current.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
