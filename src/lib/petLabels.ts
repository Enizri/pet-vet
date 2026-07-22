import { t } from '@/lib/i18n';

// DB stores English enums (Male/Female, Dog/Cat/Other). Display strings go
// through t() so the pet card and form pills flip with the active language.

export function sexLabel(sex: string | null | undefined): string {
  if (sex === 'Male') return t('petDetail.sex.male');
  if (sex === 'Female') return t('petDetail.sex.female');
  return sex || '';
}

export function speciesLabel(species: string | null | undefined): string {
  if (species === 'Dog') return t('petDetail.species.dog');
  if (species === 'Cat') return t('petDetail.species.cat');
  if (species === 'Other') return t('petDetail.species.other');
  return species || '';
}

export const SEX_OPTIONS = [
  {
    value: 'Female',
    get label() {
      return t('petDetail.sex.female');
    },
  },
  {
    value: 'Male',
    get label() {
      return t('petDetail.sex.male');
    },
  },
] as const;

export const SPECIES_OPTIONS = [
  {
    value: 'Dog',
    get label() {
      return t('petDetail.species.dog');
    },
  },
  {
    value: 'Cat',
    get label() {
      return t('petDetail.species.cat');
    },
  },
  {
    value: 'Other',
    get label() {
      return t('petDetail.species.other');
    },
  },
] as const;
