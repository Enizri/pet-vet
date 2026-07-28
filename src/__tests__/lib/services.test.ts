import { t } from '@/lib/i18n';
import { localizeServiceText } from '@/lib/services';

describe('localizeServiceText', () => {
  it('translates the seeded stock strings through the catalog', () => {
    expect(localizeServiceText('Sick Visit')).toBe(t('svc.sick'));
    expect(localizeServiceText('Core vaccines and parasite prevention.')).toBe(t('svc.vaccineDesc'));
  });

  it('passes vet-typed text through untouched', () => {
    expect(localizeServiceText('ניקוי אבנית')).toBe('ניקוי אבנית');
    expect(localizeServiceText('Dental Cleaning')).toBe('Dental Cleaning');
    expect(localizeServiceText(null)).toBe('');
  });
});
