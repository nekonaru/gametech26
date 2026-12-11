import { assetUrl } from '../core/paths.js';

export interface ScheduleEntry {
  npc: string;
  scene: string;
  from: string;
  to: string;
  labelKey: string;
}

export function timeToMinutes(value: string): number {
  const parts = String(value).split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
}

/** Rentang jam inklusif awal, eksklusif akhir. Mendukung rentang melewati tengah malam. */
export function isWithinHours(jam: string, from: string, to: string): boolean {
  const now = timeToMinutes(jam);
  const start = timeToMinutes(from);
  const end = timeToMinutes(to);
  if (start <= end) return now >= start && now < end;
  return now >= start || now < end;
}

export async function loadSchedules(): Promise<ScheduleEntry[]> {
  try {
    const response = await fetch(assetUrl('data/schedule.json'));
    if (!response.ok) return [];
    const data = await response.json() as { schedules?: ScheduleEntry[] };
    return data.schedules ?? [];
  } catch (error) {
    console.warn('[schedule] gagal memuat jadwal:', error);
    return [];
  }
}
