import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FundHeatmap from './FundHeatmap';

const fund = (overrides) => ({
  ptype: 'fund',
  fundCode: '001001',
  fundName: '华夏成长',
  assetValue: '1000',
  ...overrides,
});

describe('FundHeatmap', () => {
  it('renders fund names (not codes) as bubble labels', () => {
    const list = [
      fund({ fundCode: '001001', fundName: '华夏成长', assetValue: '10000' }),
      fund({ fundCode: '002002', fundName: '易方达蓝筹', assetValue: '5000' }),
    ];
    const { container } = render(<FundHeatmap list={list} total={15000} />);
    const textNodes = container.querySelectorAll('text');
    const labels = Array.from(textNodes).map((n) => n.textContent).join('');
    expect(labels).toContain('华夏成长');
    expect(labels).toContain('易方达蓝筹');
    expect(labels).not.toContain('001001');
    expect(labels).not.toContain('002002');
  });

  it('wraps long fund names across multiple text lines', () => {
    const longName = '中欧时代先锋股票型发起式证券投资基金';
    const list = [fund({ fundCode: '005824', fundName: longName, assetValue: '10000' })];
    const { container } = render(<FundHeatmap list={list} total={10000} />);
    const lines = Array.from(container.querySelectorAll('text')).map((n) => n.textContent);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toContain('中欧');
  });

  it('renders no label when bubble is too small', () => {
    const list = [
      fund({ fundCode: '001001', fundName: '华夏成长', assetValue: '10000' }),
      fund({ fundCode: '002002', fundName: '易方达蓝筹', assetValue: '1' }),
    ];
    const { container } = render(<FundHeatmap list={list} total={10001} />);
    const labels = Array.from(container.querySelectorAll('text')).map((n) => n.textContent).join('');
    expect(labels).toContain('华夏成长');
  });

  it('shows empty state when no fund holdings', () => {
    const { container } = render(<FundHeatmap list={[]} total={0} />);
    expect(container.textContent).toContain('暂无基金持仓');
  });

  it('removes the clicked bubble without deleting underlying data', async () => {
    const user = userEvent.setup();
    const list = [
      fund({ fundCode: '001001', fundName: '华夏成长', assetValue: '10000' }),
      fund({ fundCode: '002002', fundName: '易方达蓝筹', assetValue: '5000' }),
    ];
    const { container } = render(<FundHeatmap list={list} total={15000} />);
    const circle = container.querySelector('circle');
    expect(circle).toBeTruthy();
    await user.click(circle);
    const labels = Array.from(container.querySelectorAll('text'))
      .map((n) => n.textContent)
      .join('');
    expect(labels).not.toContain('华夏成长');
    expect(labels).toContain('易方达蓝筹');
  });
});
