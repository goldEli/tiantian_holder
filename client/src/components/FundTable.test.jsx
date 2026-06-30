import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FundTable, { rankPct } from './FundTable';

function mockIndexTrend(trend) {
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ({ trend }),
  })));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('rankPct', () => {
  it('returns rank/sc as a fraction', () => {
    expect(rankPct('10', '100')).toBeCloseTo(0.1);
    expect(rankPct('50', '100')).toBeCloseTo(0.5);
    expect(rankPct('1', '10')).toBeCloseTo(0.1);
  });
  it('returns sentinel 9999 for missing or malformed inputs (sortable to end)', () => {
    expect(rankPct(null, null)).toBe(9999);
    expect(rankPct('10', null)).toBe(9999);
    expect(rankPct(undefined, undefined)).toBe(9999);
    expect(rankPct('abc', 'def')).toBe(9999);
    expect(rankPct('10', '0')).toBe(9999);
  });
  it('produces sortable values where smaller means better rank', () => {
    const cells = [
      rankPct('50', '100'),
      rankPct('10', '100'),
      rankPct(null, null),
      rankPct('80', '100'),
      rankPct('2', '50'),
    ];
    const sorted = [...cells].sort((a, b) => a - b);
    expect(sorted).toEqual([0.04, 0.1, 0.5, 0.8, 9999]);
  });
  it('1/10 ranks better than 5/100', () => {
    expect(rankPct('1', '10')).toBeGreaterThan(rankPct('5', '100'));
  });
});

describe('FundTable', () => {
  it('shows empty state when no fund holdings', () => {
    render(<FundTable list={[]} ranks={{}} />);
    expect(screen.getByText('暂无基金持仓')).toBeInTheDocument();
  });

  it('shows empty state when list contains only non-fund types', () => {
    render(<FundTable list={[{ ptype: 'hqb', fundCode: '001' }]} ranks={{}} />);
    expect(screen.getByText('暂无基金持仓')).toBeInTheDocument();
  });

  it('renders a table when funds exist', () => {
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
    expect(container.querySelector('table')).toBeTruthy();
    const link = screen.getByRole('link', { name: '001' });
    expect(link).toHaveAttribute('href', 'https://fund.eastmoney.com/001.html');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renders 1-week and 1-month rank column headers', () => {
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '0', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    render(<FundTable list={list} ranks={{ '001': { rank: '5', sc: '100', rank1w: '2', sc1w: '100' } }} />);
    expect(screen.getByRole('columnheader', { name: '近1周排名' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '近1月排名' })).toBeInTheDocument();
  });

  it('renders 1-week and 1-month stage growth column headers and values', () => {
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '0', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    const { container } = render(<FundTable list={list} ranks={{ '001': { rank: '5', sc: '100', rank1w: '2', sc1w: '100', growth1m: 0.22, growth1w: -0.01 } }} />);
    expect(screen.getByRole('columnheader', { name: '近1周涨幅' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '近1月涨幅' })).toBeInTheDocument();
    expect(container.textContent).toContain('+0.22%');
    expect(container.textContent).toContain('-0.01%');
  });

  it('suggests 卖出 when 1m stage growth < 0 regardless of trend', async () => {
    mockIndexTrend('up');
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '100', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    const ranks = { '001': { rank: '5', sc: '100', rank1w: '2', sc1w: '100', growth1m: -0.5, growth1w: 0.3 } };
    render(<FundTable list={list} ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('卖出')).toBeInTheDocument();
    });
  });

  it('suggests 卖出一半 when 1w stage growth < 0 (and 1m not negative)', async () => {
    mockIndexTrend('up');
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '100', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    const ranks = { '001': { rank: '5', sc: '100', rank1w: '2', sc1w: '100', growth1m: 0.5, growth1w: -0.2 } };
    render(<FundTable list={list} ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('卖出一半')).toBeInTheDocument();
    });
  });

  it('sorts 1-month rank ascending on first click (best rank first)', () => {
    const list = [
      { ptype: 'fund', fundCode: 'A', fundName: '基金A', assetValue: '1000', constantProfit: '0', constantProfitRate: '0%', dailyProfit: '0' },
      { ptype: 'fund', fundCode: 'B', fundName: '基金B', assetValue: '1000', constantProfit: '0', constantProfitRate: '0%', dailyProfit: '0' },
      { ptype: 'fund', fundCode: 'C', fundName: '基金C', assetValue: '1000', constantProfit: '0', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    const ranks = {
      A: { rank: '50', sc: '100' },
      B: { rank: '5', sc: '100' },
    };
    const { container } = render(<FundTable list={list} ranks={ranks} />,
    );
    const header = screen.getByRole('columnheader', { name: '近1月排名' });
    fireEvent.click(header.querySelector('div'));

    const rows = Array.from(container.querySelectorAll('tbody tr'));
    expect(rows[0].textContent).toContain('5/100');
    expect(rows[1].textContent).toContain('50/100');
    expect(rows[2].textContent).toContain('--');
  });

  it('renders the suggestion column header', () => {
    mockIndexTrend('unknown');
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '0', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    render(<FundTable list={list} ranks={{ '001': { rank: '5', sc: '100' } }} />);
    expect(screen.getByRole('columnheader', { name: '操作建议' })).toBeInTheDocument();
  });

  it('suggests 卖出 when down trend and 1m rank lagging', async () => {
    mockIndexTrend('down');
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '100', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    const ranks = { '001': { rank: '80', sc: '100', rank1w: '50', sc1w: '100' } };
    render(<FundTable list={list} ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('卖出')).toBeInTheDocument();
    });
  });

  it('suggests 卖出一半 when up trend, 1m lagging but 1w leading', async () => {
    mockIndexTrend('up');
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '100', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    const ranks = { '001': { rank: '80', sc: '100', rank1w: '10', sc1w: '100' } };
    render(<FundTable list={list} ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('卖出一半')).toBeInTheDocument();
    });
  });

  it('suggests 持有 when trend unknown', async () => {
    mockIndexTrend('unknown');
    const list = [
      { ptype: 'fund', fundCode: '001', fundName: 'A', assetValue: '1', constantProfit: '-100', constantProfitRate: '0%', dailyProfit: '0' },
    ];
    const ranks = { '001': { rank: '80', sc: '100', rank1w: '80', sc1w: '100' } };
    render(<FundTable list={list} ranks={ranks} />);
    await waitFor(() => {
      expect(screen.getByText('持有')).toBeInTheDocument();
    });
  });
});
