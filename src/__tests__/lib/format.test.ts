import { formatILS, formatSlotLabel } from '@/lib/format';

describe('formatILS', () => {
  it('keeps whole shekels whole', () => {
    expect(formatILS(250)).toBe('₪250');
  });

  it('keeps two decimals otherwise', () => {
    expect(formatILS(99.5)).toBe('₪99.50');
  });
});

describe('formatSlotLabel', () => {
  it('formats an hour+minute pair in the active locale', () => {
    expect(formatSlotLabel(9, 0)).toBe('9:00 AM');
    expect(formatSlotLabel(15, 30)).toBe('3:30 PM');
  });
});
