import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useRationSync } from './useRationSync';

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

describe('useRationSync', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('runs through 3 state steps then calls onDone', async () => {
    const messages = [
      { step: 'active', text: '进行中' },
      { step: 'paused', text: '暂停' },
      { step: 'terminated', text: '终止' },
      { step: 'done', status: 'ok', text: '同步完成' },
    ].map((m) => JSON.stringify(m));

    const onDone = vi.fn().mockResolvedValue();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeStream(messages)));

    const { result } = renderHook(() => useRationSync(onDone));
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

  it('reports error step text and skips onDone', async () => {
    const messages = [
      JSON.stringify({ step: 'active', text: '进行中' }),
      JSON.stringify({ step: 'error', status: 'error', text: 'fail' }),
    ];
    const onDone = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeStream(messages)));
    const { result } = renderHook(() => useRationSync(onDone));
    await act(async () => {
      await result.current.doSync();
    });
    expect(result.current.statusText).toContain('错误');
    expect(onDone).not.toHaveBeenCalled();
  });
});
