import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { BookScreen } from '@/components/appointments/BookScreen';
import { ServicePicker } from '@/components/appointments/ServicePicker';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { listVetServices } from '@/lib/api';
import { formatILS } from '@/lib/format';
import { t } from '@/lib/i18n';
import { asVisitType, localizeServiceText } from '@/lib/services';
import { colors, fonts } from '@/lib/theme';
import type { VetService } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Wizard step 3: pick a service from the chosen vet's own menu (the vet was
// picked one step earlier, so their vet_services rows are the menu here). The
// service travels on as id + snapshot params — the booking persists the name
// and price the client saw, even if the vet edits the service later.
export default function BookService() {
  const params = useLocalSearchParams<{ visitType: string; vetId: string; vetName: string; petName?: string }>();
  const visitType = asVisitType(params.visitType);
  const vetId = params.vetId ?? '';

  const { data, loading, error, reload } = useLoad<VetService[]>(() => listVetServices(vetId));
  const services = (data ?? []).filter((s) => s.visit_type === visitType);

  const pick = (id: string) => {
    const svc = services.find((s) => s.id === id)!;
    router.push({
      pathname: '/book/date',
      params: {
        ...params,
        visitType,
        serviceId: id,
        // Localized: the snapshot the booking persists is the text the client
        // actually saw (Hebrew mode books "ביקור חולה", not "Sick Visit").
        serviceName: localizeServiceText(svc.name),
        servicePrice: formatILS(svc.price),
      },
    });
  };

  return (
    <BookScreen
      title={t('appts.selectService')}
      subtitle={params.petName ? t('appts.forPet', { name: params.petName }) : undefined}
    >
      {loading && !data ? (
        <View style={{ gap: 10, marginTop: 12 }}>
          <SkeletonBlocks shapes={[72, 72, 72, 72]} />
        </View>
      ) : error && !data ? (
        <ErrorView message={error} onRetry={reload} />
      ) : services.length === 0 ? (
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 12.5,
            color: colors.muted,
            textAlign: 'center',
            marginTop: 24,
          }}
        >
          {t('appts.noServices')}
        </Text>
      ) : (
        <ServicePicker services={services} onSelect={pick} />
      )}
    </BookScreen>
  );
}
