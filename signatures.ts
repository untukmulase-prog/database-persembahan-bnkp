import type { ChurchSettings, OfficialInfo } from '../types/church';

export interface ResolvedSignatories {
  sekretaris: OfficialInfo;
  kolektor1: OfficialInfo;
  kolektor2: OfficialInfo;
  ketuaBpmj: OfficialInfo;
  bendahara: OfficialInfo;
  ketuaMajelis: OfficialInfo;
}

const FALLBACK_DEFAULTS: ResolvedSignatories = {
  sekretaris: {
    id: 'sekretaris',
    roleLabel: 'Sekertaris BPMJ',
    name: 'ALIRAN BERKAT LASE',
    titleOrNip: 'Sekertaris BPMJ',
    signatureDataUrl: '',
  },
  kolektor1: {
    id: 'kolektor1',
    roleLabel: 'Petugas Kolekto 1',
    name: 'SNK.Julitina Harefa',
    titleOrNip: 'Petugas Kolekto 1',
    signatureDataUrl: '',
  },
  kolektor2: {
    id: 'kolektor2',
    roleLabel: 'Petugas Kolekto 2',
    name: 'SNK.Sadarmwati Zalukhu',
    titleOrNip: 'Petugas Kolekto 2',
    signatureDataUrl: '',
  },
  ketuaBpmj: {
    id: 'kmj',
    roleLabel: 'Ketua BPMJ',
    name: 'KHRISTIAN LASE',
    titleOrNip: 'Ketua BPMJ',
    signatureDataUrl: '',
  },
  bendahara: {
    id: 'bendahara',
    roleLabel: 'Bendahara Jemaat',
    name: 'ADIELI ZALUKHU',
    titleOrNip: 'Bendahara Jemaat',
    signatureDataUrl: '',
  },
  ketuaMajelis: {
    id: 'ketua_majelis',
    roleLabel: 'Ketua Majelis',
    name: 'Yamani Waruwu S.Th',
    titleOrNip: 'Ketua Majelis',
    signatureDataUrl: '',
  },
};

function isPlaceholder(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return !trimmed || /_{3,}/.test(trimmed);
}

function resolveOne(found: OfficialInfo | undefined, fallback: OfficialInfo): OfficialInfo {
  if (!found) return fallback;
  return {
    ...fallback,
    ...found,
    name: isPlaceholder(found.name) ? fallback.name : found.name,
    roleLabel: isPlaceholder(found.roleLabel) ? fallback.roleLabel : found.roleLabel,
    titleOrNip: found.titleOrNip ?? fallback.titleOrNip,
    signatureDataUrl: found.signatureDataUrl || '',
  };
}

/**
 * Resolves editable signatory names/titles from Settings while guaranteeing the exact
 * BNKP Jemaat Dima Muzoi Resort 34 fixed Word-document positions never shift.
 */
export function resolveSignatories(settings: ChurchSettings): ResolvedSignatories {
  const list = settings.officials ?? [];
  return {
    sekretaris: resolveOne(
      list.find((o) => o.id === 'sekretaris'),
      FALLBACK_DEFAULTS.sekretaris
    ),
    kolektor1: resolveOne(
      list.find((o) => o.id === 'kolektor1' || o.id === 'kolektan'),
      FALLBACK_DEFAULTS.kolektor1
    ),
    kolektor2: resolveOne(
      list.find((o) => o.id === 'kolektor2'),
      FALLBACK_DEFAULTS.kolektor2
    ),
    ketuaBpmj: resolveOne(
      list.find((o) => o.id === 'kmj' || o.id === 'pendeta'),
      FALLBACK_DEFAULTS.ketuaBpmj
    ),
    bendahara: resolveOne(
      list.find((o) => o.id === 'bendahara'),
      FALLBACK_DEFAULTS.bendahara
    ),
    ketuaMajelis: resolveOne(
      list.find((o) => o.id === 'ketua_majelis'),
      FALLBACK_DEFAULTS.ketuaMajelis
    ),
  };
}
