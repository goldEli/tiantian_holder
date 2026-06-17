import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import RationTable from './RationTable';

describe('RationTable', () => {
  it('shows empty state when no items', () => {
    render(<RationTable items={[]} stateLabel="进行中" />);
    expect(screen.getByText('暂无进行中的定投计划')).toBeInTheDocument();
  });

  it('renders a table when items exist', () => {
    const items = [
      {
        bizName: '基金定投',
        planId: 'p1',
        productCode: '001',
        productName: '测试基金A',
        amount: '500',
        amountMin: null,
        amountMax: null,
        successTimes: 5,
        cumulativeAmount: '2500',
        periodType: '每月',
        nextDeductDate: '2026-07-01',
        planType: '普通定投',
        profit: '20',
        profitRate: '0.5',
        bankInfo: '招商(0001)',
      },
    ];
    const { container } = render(<RationTable items={items} stateLabel="进行中" />);
    expect(container.querySelector('table')).toBeTruthy();
    expect(screen.getByRole('link', { name: '001' })).toHaveAttribute('href', 'https://fund.eastmoney.com/001.html');
  });

  it('shows amountMin~amountMax range when both are present', async () => {
    const items = [
      {
        bizName: '基金定投',
        planId: 'p2',
        productCode: '002',
        productName: '区间基金',
        amount: '500',
        amountMin: '300',
        amountMax: '800',
      },
    ];
    const { container } = render(<RationTable items={items} stateLabel="进行中" />);
    await waitFor(() => {
      expect(container.innerHTML).toContain('300');
      expect(container.innerHTML).toContain('800');
    });
  });
});
