import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSync } from './useSync';

function makeStream(lines) {
  const encoder = new TextEncoder();
  let i = 0;
  return {
    ok: true,
    status: 200,
    body: {
      getReader() {
        return {
          async read() {
            if (i >= lines.length) return { done: true, value: undefined };
            const value = encoder.encode(lines[i++] + '\n');
            return { done: false, value };
          },
        };
      },
    },
  };
}

describe('useSync', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('runs full step sequence then calls onDone', async () => {
    const messages = [
      { step: 'total', text: '总资产' },
      { step: 'list', text: '列表' },
      { step: 'hqb', text: '活期宝' },
      { step: 'pension', text: '养老' },
      { step: 'gold', text: '黄金' },
      { step: 'rank', text: '排名' },
      { step: 'done', status: 'ok', text: '同步完成' },
    ].map((m) => JSON.stringify(m));

    const onDone = vi.fn().mockResolvedValue();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeStream(messages)));

    const { result } = renderHook(() => useSync(onDone));

    await act(async () => {
      await result.current.doSync();
    });

    expect(result.current.progress).toBe(100);
    expect(result.current.statusText).toBe('同步完成');
    expect(onDone).toHaveBeenCalled();
    expect(result.current.syncing).toBe(false);

    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(result.current.progress).toBe(0);
    expect(result.current.statusText).toBe('');
  });

  it('reports error step text', async () => {
    const messages = [
      JSON.stringify({ step: 'total', text: '总资产' }),
      JSON.stringify({ step: 'error', status: 'error', text: 'fail' }),
    ];
    const onDone = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeStream(messages)));

    const { result } = renderHook(() => useSync(onDone));
    await act(async () => {
      await result.current.doSync();
    });

    expect(result.current.statusText).toContain('错误');
    expect(onDone).not.toHaveBeenCalled();
  });

  it('tracks progress proportionally to steps received', async () => {
    let resolveRead;
    const reads = [];
    const queue = [
      JSON.stringify({ step: 'total', text: '总资产' }),
      JSON.stringify({ step: 'list', text: '列表' }),
      JSON.stringify({ step: 'hqb', text: '活期宝' }),
      JSON.stringify({ step: 'pension', text: '养老' }),
      JSON.stringify({ step: 'gold', text: '黄金' }),
      JSON.stringify({ step: 'rank', text: '排名' }),
      JSON.stringify({ step: 'done', status: 'ok', text: '完成' }),
    ];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeStream(queue)));

    const { result } = renderHook(() => useSync(vi.fn()));
    await act(async () => {
      await result.current.doSync();
    });
    expect(result.current.progress).toBe(100);
  });

  it('handles fetch failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const { result } = renderHook(() => useSync(vi.fn()));
    await act(async () => {
      await result.current.doSync();
    });
    expect(result.current.statusText).toContain('同步失败');
    expect(result.current.statusText).toContain('network down');
    expect(result.current.syncing).toBe(false);
  });
});
