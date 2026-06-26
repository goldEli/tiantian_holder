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

  it('shows emoji checkbox for held and empty checkbox for not held', () => {
    const items = [
      {
        fundCode: '001',
        fundName: '已持有基金',
        company: '某基金',
        riskLevel: '3',
        fundLevel: '5',
        syl: '5.0',
        rank: '1',
        sc: '100',
        held: true,
      },
      {
        fundCode: '002',
        fundName: '未持有基金',
        company: '某基金',
        riskLevel: '3',
        fundLevel: '5',
        syl: '3.0',
        rank: '2',
        sc: '100',
        held: false,
      },
    ];
    render(<RecommendTable items={items} periodLabel="近1月" />);
    expect(screen.getByText('已持仓')).toBeInTheDocument();
    const rows = screen.getAllByRole('row');
    const heldRow = rows.find((r) => r.textContent.includes('已持有基金'));
    const notHeldRow = rows.find((r) => r.textContent.includes('未持有基金'));
    expect(heldRow.textContent).toContain('✅');
    expect(notHeldRow.textContent).toContain('⬜');
  });
});
