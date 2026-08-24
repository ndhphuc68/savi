import { describe, expect, it } from '@jest/globals';

import { DEFAULT_LOCALE, t } from '@/lib/i18n/translations';

describe('translations', () => {
  it('defaults to Vietnamese with diacritics', () => {
    expect(DEFAULT_LOCALE).toBe('vi');
    expect(t('overview')).toBe('Tổng quan');
    expect(t('account')).toBe('Tài khoản');
    expect(t('addTransaction')).toBe('Thêm giao dịch');
  });

  it('supports English translations', () => {
    expect(t('overview', 'en')).toBe('Overview');
    expect(t('account', 'en')).toBe('Account');
    expect(t('addTransaction', 'en')).toBe('Add transaction');
  });
});
