import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import HqbTable from './HqbTable';

describe('HqbTable', () => {
  it('shows empty state when hqb is null', () => {
    render(<HqbTable hqb={null} />);
    expect(screen.getByText('暂无活期宝持仓')).toBeInTheDocument();
  });

  it('shows empty state when holds is empty', () => {
    render(<HqbTable hqb={{ holds: [] }} />);
    expect(screen.getByText('暂无活期宝持仓')).toBeInTheDocument();
  });

  it('renders a table with provided holds', () => {
    const hqb = {
      holds: [{
        fundName: '余额宝',
        fundCode: '000198',
        assetValue: '1000.00',
        availableVol: '900.00',
        currentRealBalance: '1000.00',
        unpaidProfit: '0.50',
        unitAccrual: '0.6543',
        annual7D: '2.150',
        navDate: '2026-06-13',
      }],
    };
    const { container } = render(<HqbTable hqb={hqb} />);
    expect(container.querySelector('table')).toBeTruthy();
    expect(screen.getByRole('link', { name: '000198' })).toHaveAttribute('href', 'https://fund.eastmoney.com/000198.html');
  });
});
