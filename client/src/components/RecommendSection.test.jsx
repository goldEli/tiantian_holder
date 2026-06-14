import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import RecommendSection from './RecommendSection';

function jsonResponse(body) {
  return { ok: true, json: async () => body };
}

describe('RecommendSection', () => {
  beforeEach(() => {});
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows empty hint when cache is empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ empty: true, cached: false, periods: [
        { id: 'w', label: '近1周' },
        { id: 'm', label: '近1月' },
        { id: 'q', label: '近3月' },
        { id: 'hy', label: '近6月' },
        { id: 'y', label: '近1年' },
      ] })),
    );
    render(<RecommendSection />);
    await waitFor(() => {
      expect(screen.getByText(/暂无推荐数据/)).toBeInTheDocument();
    });
    expect(screen.getByRole('tab', { name: '近1月' })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders default 近1月 tab and switches to 近1周', async () => {
    const cached = {
      cached: true,
      ts: Date.now(),
      age_sec: 1,
      periods: [
        { id: 'w', label: '近1周' },
        { id: 'm', label: '近1月' },
      ],
      byPeriod: {
        w: [{ fundCode: '111', fundName: '周冠军', company: 'A', riskLevel: '3', fundLevel: '5', syl: '5.0', rank: '1', sc: '100' }],
        m: [{ fundCode: '222', fundName: '月冠军', company: 'B', riskLevel: '3', fundLevel: '5', syl: '15.0', rank: '1', sc: '100' }],
      },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(cached)));
    render(<RecommendSection />);

    await waitFor(() => expect(screen.getByText('月冠军')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('tab', { name: '近1周' }));
    await waitFor(() => expect(screen.getByText('周冠军')).toBeInTheDocument());
  });
});
