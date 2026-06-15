import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ThemeToggle from './ThemeToggle';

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

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    mockMatchMedia(false);
  });
  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('renders auto label by default', () => {
    render(<ThemeToggle />);
    expect(screen.getByRole('button', { name: '切换主题' })).toHaveTextContent('跟随系统');
  });

  it('cycles label on click and updates document class', () => {
    render(<ThemeToggle />);
    const btn = screen.getByRole('button', { name: '切换主题' });

    fireEvent.click(btn);
    expect(btn).toHaveTextContent('浅色');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(btn);
    expect(btn).toHaveTextContent('深色');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(btn);
    expect(btn).toHaveTextContent('跟随系统');
  });
});
