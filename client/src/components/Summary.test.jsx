import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Summary from './Summary';

describe('Summary', () => {
  it('renders all 7 cards with formatted values', () => {
    const total = {
      total: '12345.67',
      fund: '8000',
      hqb: '2000.5',
      tg: '0',
      gdlc: '0',
      pension: '1000',
      gold: '345.17',
    };
    const { container } = render(<Summary total={total} />);
    expect(container.querySelectorAll('[class*="rounded-xl"]').length).toBe(7);
    expect(screen.getByText('12,345.67')).toBeInTheDocument();
    expect(screen.getByText('总资产')).toBeInTheDocument();
    expect(screen.getByText('黄金资产')).toBeInTheDocument();
  });

  it('marks zero values with text-muted-foreground class', () => {
    const { container } = render(<Summary total={{ total: '0', fund: '100' }} />);
    const boldElements = container.querySelectorAll('.text-muted-foreground');
    const hasZeroWithMutedClass = Array.from(boldElements).some(
      (el) => el.textContent === '0.00'
    );
    expect(hasZeroWithMutedClass).toBe(true);
  });

  it('renders -- when total is missing', () => {
    const { container } = render(<Summary total={null} />);
    expect(container.querySelectorAll('[class*="rounded-xl"]').length).toBe(7);
    const boldElements = container.querySelectorAll('.text-xl');
    expect(boldElements[0].textContent).toBe('--');
  });
});
