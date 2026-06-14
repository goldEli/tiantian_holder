import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ThemeToggle from './ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('renders auto label by default', () => {
    render(<ThemeToggle />);
    expect(screen.getByRole('button', { name: '切换主题' })).toHaveTextContent('跟随系统');
  });

  it('cycles label on click and updates document attribute', () => {
    render(<ThemeToggle />);
    const btn = screen.getByRole('button', { name: '切换主题' });

    fireEvent.click(btn);
    expect(btn).toHaveTextContent('浅色');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(btn);
    expect(btn).toHaveTextContent('深色');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    fireEvent.click(btn);
    expect(btn).toHaveTextContent('跟随系统');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('exposes current mode via data attribute', () => {
    localStorage.setItem('theme', 'dark');
    render(<ThemeToggle />);
    const btn = screen.getByRole('button', { name: '切换主题' });
    expect(btn.getAttribute('data-theme-mode')).toBe('dark');
  });
});
