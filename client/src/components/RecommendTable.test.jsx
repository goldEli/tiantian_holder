import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import RecommendTable from './RecommendTable';

describe('RecommendTable', () => {
  it('shows empty state when no items', () => {
    render(<RecommendTable items={[]} periodLabel="近1月" />);
    expect(screen.getByText('暂无近1月推荐数据')).toBeInTheDocument();
  });

  it('renders a table when items exist', () => {
    const items = [
      {
        fundCode: '001',
        fundName: '测试基金A',
        company: '某基金',
        riskLevel: '4',
        fundLevel: '5',
        syl: '12.5',
        rank: '3',
        sc: '100',
      },
    ];
    const { container } = render(<RecommendTable items={items} periodLabel="近1月" />);
    expect(container.querySelector('table')).toBeTruthy();
    expect(screen.getByRole('link', { name: '001' })).toHaveAttribute('href', 'https://fund.eastmoney.com/001.html');
  });
});
