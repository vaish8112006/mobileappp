import { CareerBreak, TimelineRelation } from '../types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toUtcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysInMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

export function formatIsoDate(iso: string, style: 'short' | 'monthYear' = 'short'): string {
  if (!isValidIsoDate(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  if (style === 'monthYear') {
    return `${months[m - 1]} ${y}`;
  }
  return `${months[m - 1]} ${d}, ${y}`;
}

export function formatDateRange(
  startDate: string,
  endDate: string | null,
  isOngoing: boolean,
): string {
  const startLabel = formatIsoDate(startDate, 'monthYear');
  if (isOngoing || !endDate) {
    return `${startLabel} – Present`;
  }
  return `${startLabel} – ${formatIsoDate(endDate, 'monthYear')}`;
}

export function formatDurationLabel(
  startDate: string,
  endDate: string | null,
  isOngoing: boolean,
): string {
  if (!isValidIsoDate(startDate)) return '';
  const endRef = isOngoing || !endDate ? todayIsoDate() : endDate;
  if (!isValidIsoDate(endRef)) return '';

  const startMs = toUtcMs(startDate);
  const endMs = toUtcMs(endRef);
  if (endMs < startMs) return '';

  const totalDays = Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
  if (totalDays < 30) {
    return `${totalDays} ${totalDays === 1 ? 'day' : 'days'}`;
  }

  const totalMonths = Math.max(1, Math.round(totalDays / 30.4375));
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'mo' : 'mos'}`);
  return parts.join(' ');
}

export function validateDateRange(
  startDate: string,
  endDate: string | null,
  isOngoing: boolean,
): string | null {
  if (!startDate.trim() || !isValidIsoDate(startDate.trim())) {
    return 'Please select a valid start date.';
  }
  const today = todayIsoDate();
  if (startDate > today) {
    return 'Start date cannot be in the future.';
  }
  if (!isOngoing) {
    if (!endDate || !endDate.trim() || !isValidIsoDate(endDate.trim())) {
      return 'Please select a valid end date, or mark this break as ongoing.';
    }
    if (endDate < startDate) {
      return 'End date cannot be earlier than the start date.';
    }
    if (endDate > today) {
      return 'End date cannot be in the future. Mark this break as ongoing if it continues.';
    }
  }
  return null;
}

export function sortBreaksChronologically(
  breaks: CareerBreak[],
  order: 'asc' | 'desc' = 'asc',
): CareerBreak[] {
  return [...breaks].sort((a, b) => {
    const diff = a.startDate.localeCompare(b.startDate);
    if (diff !== 0) return order === 'asc' ? diff : -diff;
    const aEnd = a.isOngoing || !a.endDate ? '9999-12-31' : a.endDate;
    const bEnd = b.isOngoing || !b.endDate ? '9999-12-31' : b.endDate;
    return order === 'asc' ? aEnd.localeCompare(bEnd) : bEnd.localeCompare(aEnd);
  });
}

/**
 * Detect overlapping or adjacent career-break periods without ever merging them.
 */
export function detectTimelineRelations(breaks: CareerBreak[]): TimelineRelation[] {
  const sorted = sortBreaksChronologically(breaks, 'asc');
  const today = todayIsoDate();
  const relations: TimelineRelation[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const a = sorted[i];
      const b = sorted[j];
      const aEnd = a.isOngoing || !a.endDate ? today : a.endDate;
      const aEndMs = toUtcMs(aEnd);
      const bStartMs = toUtcMs(b.startDate);
      const gapDays = Math.round((bStartMs - aEndMs) / (1000 * 60 * 60 * 24));

      if (bStartMs <= aEndMs) {
        relations.push({
          breakAId: a.id,
          breakBId: b.id,
          type: 'overlapping',
          description: `"${a.title}" and "${b.title}" overlap. They remain separate unless you choose to edit them.`,
        });
      } else if (gapDays >= 1 && gapDays <= 31) {
        relations.push({
          breakAId: a.id,
          breakBId: b.id,
          type: 'adjacent',
          description: `"${a.title}" and "${b.title}" are back-to-back (${gapDays} ${gapDays === 1 ? 'day' : 'days'} apart). They are kept separate.`,
        });
      }
    }
  }
  return relations;
}

export function buildIsoDate(year: number, month1To12: number, day: number): string {
  const clampedDay = Math.min(Math.max(1, day), daysInMonth(year, month1To12));
  return `${year}-${String(month1To12).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}
