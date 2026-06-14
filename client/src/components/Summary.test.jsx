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
    expect(container.querySelectorAll('.card').length).toBe(7);
    expect(screen.getByText('12,345.67')).toBeInTheDocument();
    expect(screen.getByText('总资产')).toBeInTheDocument();
    expect(screen.getByText('黄金资产')).toBeInTheDocument();
  });

  it('marks zero values with value-zero class', () => {
    const { container } = render(<Summary total={{ total: '0', fund: '100' }} />);
    const zeroCards = container.querySelectorAll('.value-zero');
    expect(zeroCards.length).toBeGreaterThanOrEqual(1);
  });

  it('renders -- when total is missing', () => {
    const { container } = render(<Summary total={null} />);
    expect(container.querySelectorAll('.card').length).toBe(7);
    expect(container.querySelectorAll('.value')[0].textContent).toBe('--');
  });
});
