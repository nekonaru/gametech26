import { describe, expect, it } from 'vitest';
import { isWithinHours, timeToMinutes } from './schedule.js';

describe('jadwal waktu', () => {
  it('mengurai jam dan menit', () => {
    expect(timeToMinutes('07:30')).toBe(450);
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('23:59')).toBe(1439);
  });

  it('rentang normal inklusif awal dan eksklusif akhir', () => {
    expect(isWithinHours('06:00', '06:00', '09:00')).toBe(true);
    expect(isWithinHours('08:59', '06:00', '09:00')).toBe(true);
    expect(isWithinHours('09:00', '06:00', '09:00')).toBe(false);
    expect(isWithinHours('05:59', '06:00', '09:00')).toBe(false);
  });

  it('rentang melewati tengah malam', () => {
    expect(isWithinHours('23:30', '22:00', '02:00')).toBe(true);
    expect(isWithinHours('01:00', '22:00', '02:00')).toBe(true);
    expect(isWithinHours('02:00', '22:00', '02:00')).toBe(false);
    expect(isWithinHours('12:00', '22:00', '02:00')).toBe(false);
  });
});
