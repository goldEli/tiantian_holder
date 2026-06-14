import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import FundTable from './FundTable';

describe('FundTable', () => {
  it('shows empty state when no fund holdings', () => {
    render(<FundTable list={[]} ranks={{}} />);
    expect(screen.getByText('暂无基金持仓')).toBeInTheDocument();
  });

  it('shows empty state when list contains only non-fund types', () => {
    render(<FundTable list={[{ ptype: 'hqb', fundCode: '001' }]} ranks={{}} />);
    expect(screen.getByText('暂无基金持仓')).toBeInTheDocument();
  });

  it('renders a Grid when funds exist', () => {
    const list = [
      {
        ptype: 'fund',
        fundCode: '001',
        fundName: '测试基金A',
        assetValue: '1000',
        constantProfit: '100',
        constantProfitRate: '10%',
        dailyProfit: '5',
      },
    ];
    const { container } = render(<FundTable list={list} ranks={{ '001': { rank: '5', sc: '100' } }} />);
    expect(container.querySelector('.gridjs')).toBeTruthy();
  });
});
