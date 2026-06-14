import { describe, it, expect } from 'vitest';
import { fmtMoney, moneyVal, pctClass, numClass, dailyFmt, escHtml } from './utils';

describe('fmtMoney', () => {
  it('formats numeric strings to zh-CN with 2 decimals', () => {
    expect(fmtMoney('1234.5')).toBe('1,234.50');
    expect(fmtMoney('0')).toBe('0.00');
  });

  it('returns -- for null/undefined/--', () => {
    expect(fmtMoney(null)).toBe('--');
    expect(fmtMoney(undefined)).toBe('--');
    expect(fmtMoney('--')).toBe('--');
  });

  it('returns input for non-numeric strings', () => {
    expect(fmtMoney('abc')).toBe('abc');
  });
});

describe('moneyVal', () => {
  it('parses numeric strings to floats', () => {
    expect(moneyVal('123.45')).toBe(123.45);
  });
  it('returns NaN for placeholders', () => {
    expect(Number.isNaN(moneyVal(null))).toBe(true);
    expect(Number.isNaN(moneyVal('--'))).toBe(true);
  });
});

describe('pctClass', () => {
  it('returns positive class for >0', () => {
    expect(pctClass('1.5%')).toBe('cell-pct-pos');
  });
  it('returns negative class for <0', () => {
    expect(pctClass('-0.3%')).toBe('cell-pct-neg');
  });
  it('returns neutral for 0/--/invalid', () => {
    expect(pctClass('0%')).toBe('cell-pct');
    expect(pctClass('--')).toBe('cell-pct');
    expect(pctClass(null)).toBe('cell-pct');
    expect(pctClass('not-a-number')).toBe('cell-pct');
  });
});

describe('numClass', () => {
  it('classifies positive/negative/zero', () => {
    expect(numClass('1')).toBe('cell-pos');
    expect(numClass('-1')).toBe('cell-neg');
    expect(numClass('0')).toBe('cell-num');
    expect(numClass('--')).toBe('cell-num');
    expect(numClass(null)).toBe('cell-num');
  });
});

describe('dailyFmt', () => {
  it('prefixes positive values with +', () => {
    expect(dailyFmt('12.34')).toBe('+12.34');
  });
  it('keeps negatives without extra +', () => {
    expect(dailyFmt('-3.21')).toBe('-3.21');
  });
  it('returns -- when input is --', () => {
    expect(dailyFmt('--')).toBe('--');
  });
});

describe('escHtml', () => {
  it('escapes HTML special characters', () => {
    expect(escHtml('<a href="x">&\'</a>'))
      .toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  });
});
