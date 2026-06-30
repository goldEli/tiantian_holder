import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import RationTable from './RationTable';

function mockIndexTrend(trend) {
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ({ trend }),
  })));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  it('renders 1-week and 1-month rank column headers', () => {
    const items = [
      { planId: 'p1', productCode: '001', productName: 'A' },
    ];
    render(<RationTable items={items} stateLabel="进行中" ranks={{ '001': { rank: '5', sc: '100', rank1w: '2', sc1w: '100' } }} />);
    expect(screen.getByRole('columnheader', { name: '近1周排名' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '近1月排名' })).toBeInTheDocument();
  });

  it('renders 1-week and 1-month stage growth column headers and values', () => {
    const items = [
      { planId: 'p1', productCode: '001', productName: 'A' },
    ];
    const { container } = render(<RationTable items={items} stateLabel="进行中" ranks={{ '001': { rank: '5', sc: '100', rank1w: '2', sc1w: '100', growth1m: -1.5, growth1w: 0.3 } }} />);
    expect(screen.getByRole('columnheader', { name: '近1周涨幅' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '近1月涨幅' })).toBeInTheDocument();
    expect(container.textContent).toContain('-1.50%');
    expect(container.textContent).toContain('+0.30%');
  });

  it('suggests 暂停定投 when 1m stage growth < 0 regardless of trend', async () => {
    mockIndexTrend('up');
    const items = [
      { planId: 'p1', productCode: '001', productName: 'A', profit: '100' },
    ];
    const ranks = { '001': { rank: '5', sc: '100', rank1w: '2', sc1w: '100', growth1m: -0.5, growth1w: 0.3 } };
    render(<RationTable items={items} stateLabel="进行中" ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('暂停定投')).toBeInTheDocument();
    });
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

  it('renders the suggestion column header', () => {
    mockIndexTrend('unknown');
    const items = [{ planId: 'p1', productCode: '001', productName: 'A' }];
    render(<RationTable items={items} stateLabel="进行中" ranks={{ '001': { rank: '5', sc: '100' } }} />);
    expect(screen.getByRole('columnheader', { name: '操作建议' })).toBeInTheDocument();
  });

  it('suggests 暂停定投 when down trend and 1m rank lagging', async () => {
    mockIndexTrend('down');
    const items = [
      { planId: 'p1', productCode: '001', productName: 'A', profit: '100' },
    ];
    const ranks = { '001': { rank: '80', sc: '100', rank1w: '50', sc1w: '100' } };
    render(<RationTable items={items} stateLabel="进行中" ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('暂停定投')).toBeInTheDocument();
    });
  });

  it('suggests 继续 when up trend and ranks leading', async () => {
    mockIndexTrend('up');
    const items = [
      { planId: 'p1', productCode: '001', productName: 'A', profit: '100' },
    ];
    const ranks = { '001': { rank: '10', sc: '100', rank1w: '10', sc1w: '100' } };
    render(<RationTable items={items} stateLabel="进行中" ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('继续')).toBeInTheDocument();
    });
  });
});
