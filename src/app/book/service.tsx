import { router, useLocalSearchParams } from 'expo-router';
import { BookScreen } from '@/components/appointments/BookScreen';
import { ServicePicker } from '@/components/appointments/ServicePicker';
import { t } from '@/lib/i18n';
import { asVisitType, SERVICES } from '@/lib/services';

// Wizard step 3: pick the service for the chosen visit type.
export default function BookService() {
  const params = useLocalSearchParams<{ visitType: string; vetId: string; vetName: string; petName?: string }>();
  const visitType = asVisitType(params.visitType);

  return (
    <BookScreen
      title={t('appts.selectService')}
      subtitle={params.petName ? t('appts.forPet', { name: params.petName }) : undefined}
    >
      <ServicePicker
        services={SERVICES[visitType]}
        selectedIdx={-1}
        onSelect={(i) =>
          router.push({ pathname: '/book/date', params: { ...params, visitType, serviceIdx: String(i) } })
        }
      />
    </BookScreen>
  );
}
