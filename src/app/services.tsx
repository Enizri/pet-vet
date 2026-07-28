import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { deleteVetService, listVetServices, upsertVetService } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { formatILS } from '@/lib/format';
import { t } from '@/lib/i18n';
import { localizeServiceText, VISIT_TYPES } from '@/lib/services';
import { fonts, useTheme } from '@/lib/theme';
import { isVetSide, type VetService, type VisitType } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Labels for the visit-type segments — same catalog keys the client wizard uses.
const TYPE_LABEL: Record<VisitType, () => string> = {
  'In-Clinic': () => t('appts.catInClinic'),
  'Home Visit': () => t('appts.catHomeVisit'),
  Virtual: () => t('appts.catVirtual'),
};

// What the vet is currently typing: a fresh service (no id) or an edit of an
// existing one. Price stays a string until save — it's a text field.
// stockName/stockDesc hold the STORED text of the row being edited: the form
// shows the localized text (same as the list — no English surprise in Hebrew
// mode), and save compares against the localized original so an untouched
// field writes the stored string back and the stock row keeps translating.
type Draft = {
  id?: string;
  name: string;
  description: string;
  price: string;
  stockName?: string;
  stockDesc?: string;
};

// What to persist for a field: edited → the vet's words, as typed; untouched →
// the original stored text (not its translation).
function fieldToSave(typed: string, stock: string | undefined): string {
  return stock !== undefined && typed.trim() === localizeServiceText(stock) ? stock : typed.trim();
}

// The vet's own service menu: what clients can book, and what it costs. A root
// stack route rather than a (vet) tab — expo-router registers every file in
// that group as a tab (see team.tsx).
export default function Services() {
  const { colors } = useTheme();
  const { user, role } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<VetService[]>(() => listVetServices(user!.id));
  const [visitType, setVisitType] = useState<VisitType>('In-Clinic');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  // Guard only — RLS pins every write to the caller's own rows.
  if (role && !isVetSide(role)) return <Redirect href="/" />;

  const services = (data ?? []).filter((s) => s.visit_type === visitType);

  async function save() {
    const d = draft!;
    const price = Number(d.price.replace(',', '.'));
    if (!d.name.trim() || d.price.trim() === '' || !Number.isFinite(price) || price < 0) {
      Alert.alert(t('services.invalidTitle'), t('services.invalidBody'));
      return;
    }
    setSaving(true);
    try {
      await upsertVetService(user!.id, {
        id: d.id,
        visit_type: visitType,
        name: fieldToSave(d.name, d.stockName),
        description: fieldToSave(d.description, d.stockDesc) || null,
        price,
        ...(d.id ? {} : { position: services.length }),
      });
      setDraft(null);
      await reload();
    } catch (e) {
      Alert.alert(t('services.saveFailTitle'), errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(svc: VetService) {
    Alert.alert(t('services.deleteTitle'), t('services.deleteBody', { name: localizeServiceText(svc.name) }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('services.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteVetService(svc.id);
            setDraft(null);
            await reload();
          } catch (e) {
            Alert.alert(t('services.deleteFailTitle'), errorMessage(e));
          }
        },
      },
    ]);
  }

  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <StackHeader title={t('services.title')} onBack={() => router.back()} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[46, 90, 90, 90]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <StackHeader title={t('services.title')} subtitle={t('services.subtitle')} onBack={() => router.back()} />

      <SegmentedControl
        segments={VISIT_TYPES.map((v) => TYPE_LABEL[v]())}
        value={TYPE_LABEL[visitType]()}
        onChange={(label) => {
          setVisitType(VISIT_TYPES.find((v) => TYPE_LABEL[v]() === label) ?? 'In-Clinic');
          setDraft(null);
        }}
      />

      <View style={{ gap: 10, marginTop: 14 }}>
        {services.length === 0 && !draft && (
          <Card style={{ alignItems: 'center', paddingVertical: 26 }}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
              {t('services.empty')}
            </Text>
          </Card>
        )}

        {services.map((svc) =>
          draft?.id === svc.id ? (
            <DraftCard
              key={svc.id}
              draft={draft}
              setDraft={setDraft}
              saving={saving}
              onSave={save}
              onDelete={() => confirmDelete(svc)}
            />
          ) : (
            <Pressable
              key={svc.id}
              onPress={() =>
                setDraft({
                  id: svc.id,
                  name: localizeServiceText(svc.name),
                  description: localizeServiceText(svc.description),
                  price: String(svc.price),
                  stockName: svc.name,
                  stockDesc: svc.description ?? '',
                })
              }
            >
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    {/* Stock rows translate for display; opening the edit form
                        shows (and saves) the stored text itself. */}
                    <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>
                      {localizeServiceText(svc.name)}
                    </Text>
                    {svc.description ? (
                      <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 2 }}>
                        {localizeServiceText(svc.description)}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink }}>
                    {formatILS(svc.price)}
                  </Text>
                </View>
              </Card>
            </Pressable>
          ),
        )}

        {draft && !draft.id ? (
          <DraftCard draft={draft} setDraft={setDraft} saving={saving} onSave={save} />
        ) : (
          <Button
            label={t('services.add')}
            variant="secondary"
            onPress={() => setDraft({ name: '', description: '', price: '' })}
          />
        )}
      </View>
    </Screen>
  );
}

function DraftCard({
  draft,
  setDraft,
  saving,
  onSave,
  onDelete,
}: {
  draft: Draft;
  setDraft: (d: Draft | null) => void;
  saving: boolean;
  onSave: () => void;
  onDelete?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ gap: 12 }}>
      <Field
        label={t('services.nameField')}
        value={draft.name}
        onChangeText={(name) => setDraft({ ...draft, name })}
        placeholder={t('services.namePlaceholder')}
        autoFocus={!draft.id}
      />
      <Field
        label={t('services.descField')}
        value={draft.description}
        onChangeText={(description) => setDraft({ ...draft, description })}
        placeholder={t('services.descPlaceholder')}
        multiline
      />
      <Field
        label={t('services.priceField')}
        value={draft.price}
        onChangeText={(price) => setDraft({ ...draft, price })}
        keyboardType="decimal-pad"
        placeholder="250"
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={() => setDraft(null)} />
        <Button label={t('services.save')} style={{ flex: 1 }} loading={saving} onPress={onSave} />
      </View>
      {onDelete && (
        <Text
          onPress={onDelete}
          style={{
            fontFamily: fonts.sansMed,
            fontSize: 12.5,
            color: colors.danger,
            textAlign: 'center',
            paddingVertical: 4,
          }}
        >
          {t('services.delete')}
        </Text>
      )}
    </Card>
  );
}
