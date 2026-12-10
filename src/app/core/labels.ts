import { MaterialType, PickupPeriod, PickupStatus, PickupType, PickupVolume, UserRole, Weekday } from './models';

export const MATERIALS: MaterialType[] = ['Paper', 'Plastic', 'Metal', 'Glass', 'Electronics', 'Other'];

/** Nome completo usado em títulos e tabelas. */
export const MATERIAL_LABEL: Record<MaterialType, string> = {
  Paper: 'Papel e papelão',
  Plastic: 'Plástico',
  Metal: 'Metal e alumínio',
  Glass: 'Vidro',
  Electronics: 'Eletrônicos',
  Other: 'Outros',
};

/** Nome curto usado nos chips de seleção e badges. */
export const MATERIAL_SHORT: Record<MaterialType, string> = {
  Paper: 'Papel/papelão',
  Plastic: 'Plástico',
  Metal: 'Metal',
  Glass: 'Vidro',
  Electronics: 'Eletrônicos',
  Other: 'Outros',
};

/** "Plástico, Vidro e Outros (isopor)" — lista de materiais de uma solicitação. */
export function materialsText(materials: MaterialType[], other?: string | null, short = false): string {
  const names = MATERIALS.filter(m => materials.includes(m))
    .map(m => (m === 'Other' && other ? `Outros (${other})` : (short ? MATERIAL_SHORT : MATERIAL_LABEL)[m]));
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}` : names[0] ?? '--';
}

export const STATUS_LABEL: Record<PickupStatus, string> = {
  AwaitingCollector: 'Aguardando prestador',
  Accepted: 'Aceito',
  Collecting: 'Coletando',
  Collected: 'Coletado',
  Cancelled: 'Cancelado',
  Refused: 'Recusado',
};

export const VOLUME_LABEL: Record<PickupVolume, string> = { Low: 'Baixo', Large: 'Grande' };
export const PERIOD_LABEL: Record<PickupPeriod, string> = { Morning: 'Manhã', Afternoon: 'Tarde', Evening: 'Noite' };
export const PICKUP_TYPE_LABEL: Record<PickupType, string> = { Single: 'Retirada única', Recurring: 'Fixa / Recorrente' };
export const ROLE_LABEL: Record<UserRole, string> = { Generator: 'Gerador', Collector: 'Prestador' };

export const WEEKDAYS: Weekday[] = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'];
export const WEEKDAY_LABEL: Record<Weekday, string> = { Seg: 'Seg', Ter: 'Ter', Qua: 'Qua', Qui: 'Qui', Sex: 'Sex', Sab: 'Sáb', Dom: 'Dom' };

/** "Seg, Qua e Sex" (retirada fixa). */
function weekdaysText(days: Weekday[]): string {
  const names = WEEKDAYS.filter(d => days.includes(d)).map(d => WEEKDAY_LABEL[d]);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}` : names[0] ?? '--';
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function parseDateOnly(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "27/11 às 10:10" (data e hora locais). */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Se a data/hora (ISO) cai no dia de hoje, no fuso do navegador. */
export function isToday(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const t = new Date();
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
}

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "Hoje, Tarde" · "Amanhã, Manhã" · "04 nov, Manhã" (tabelas e cards). */
export function shortWhen(date: string | null, period: PickupPeriod, weekdays: Weekday[] = []): string {
  if (!date) return `${weekdaysText(weekdays)}, ${PERIOD_LABEL[period]}`;
  const d = parseDateOnly(date);
  const today = parseDateOnly(todayIso());
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
  const day = diff === 0 ? 'Hoje' : diff === 1 ? 'Amanhã' : `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}`;
  return `${day}, ${PERIOD_LABEL[period]}`;
}

/** "04/11/2026 • Tarde" (telas de detalhe). Retirada fixa: "Toda Seg e Qui • Tarde". */
export function longWhen(date: string | null, period: PickupPeriod, weekdays: Weekday[] = []): string {
  if (!date) return `Toda ${weekdaysText(weekdays)} • ${PERIOD_LABEL[period]}`;
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y} • ${PERIOD_LABEL[period]}`;
}

/** Formata 5511912345678 → (11) 91234-5678. */
export function formatPhone(raw: string | null | undefined): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 11 && digits.startsWith('55')) digits = digits.slice(2);
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return raw;
}

/** Máscara progressiva para o campo de telefone. */
export function maskPhone(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function maskCep(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function firstName(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] || 'Usuário';
}
