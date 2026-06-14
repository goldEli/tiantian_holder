import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import RationSection from './RationSection';

function jsonResponse(body) {
  return { ok: true, json: async () => body };
}

describe('RationSection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows empty hint when cache is empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          empty: true,
          cached: false,
          states: [
            { id: 'active', label: '进行中' },
            { id: 'paused', label: '暂停' },
            { id: 'terminated', label: '终止' },
          ],
        }),
      ),
    );
    render(<RationSection />);
    await waitFor(() => {
      expect(screen.getByText(/暂无定投数据/)).toBeInTheDocument();
    });
    expect(screen.getByRole('tab', { name: '进行中' })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders default 进行中 tab and switches to 暂停', async () => {
    const cached = {
      cached: true,
      ts: Date.now(),
      age_sec: 1,
      totals: { count: 1, consecutiveDays: 30, monthlyAmount: '500' },
      states: [
        { id: 'active', label: '进行中' },
        { id: 'paused', label: '暂停' },
        { id: 'terminated', label: '终止' },
      ],
      byState: {
        active: [{
          bizName: '基金定投', planId: 'p1', productCode: '001', productName: '在投基金',
          amount: '500', successTimes: 5, cumulativeAmount: '2500', periodType: '每月',
          nextDeductDate: '2026-07-01', planType: '普通定投',
        }],
        paused: [{
          bizName: '基金定投', planId: 'p2', productCode: '002', productName: '暂停基金',
          amount: '300', successTimes: 2, cumulativeAmount: '600', periodType: '每月',
          nextDeductDate: '--', planType: '普通定投',
        }],
        terminated: [],
      },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(cached)));
    render(<RationSection />);

    await waitFor(() => expect(screen.getByText('在投基金')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('tab', { name: /暂停/ }));
    await waitFor(() => expect(screen.getByText('暂停基金')).toBeInTheDocument());
  });

  it('shows monthly summary numbers', async () => {
    const cached = {
      cached: true,
      ts: Date.now(),
      age_sec: 1,
      totals: { count: 3, consecutiveDays: 90, monthlyAmount: '1500' },
      states: [{ id: 'active', label: '进行中' }, { id: 'paused', label: '暂停' }, { id: 'terminated', label: '终止' }],
      byState: { active: [], paused: [], terminated: [] },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(cached)));
    render(<RationSection />);
    await waitFor(() => {
      expect(screen.getByText(/连续定投/)).toBeInTheDocument();
    });
    expect(screen.getByText(/90/)).toBeInTheDocument();
    expect(screen.getByText(/1,?500/)).toBeInTheDocument();
  });
});
