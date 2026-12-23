import { describe, it, expect } from 'vitest';
import { captionDirection, captionKeyFor } from './captions.js';

describe('captionKeyFor', () => {
  it('memetakan suara penting ke kunci locale takarir', () => {
    expect(captionKeyFor('footstep')).toBe('caption.footstep');
    expect(captionKeyFor('langkah_kering')).toBe('caption.footstep');
    expect(captionKeyFor('whisper')).toBe('caption.whisper');
    expect(captionKeyFor('phone_ring')).toBe('caption.phone');
  });

  it('mengembalikan null untuk suara hiasan atau key asing', () => {
    expect(captionKeyFor('ambience_pagi')).toBeNull();
    expect(captionKeyFor('kunci_asing_xyz')).toBeNull();
  });
});

describe('captionDirection', () => {
  const forward = { x: 0, z: -1 };

  it('membaca sumber di depan dan belakang', () => {
    expect(captionDirection(forward, { x: 0, z: -2 })).toBe('front');
    expect(captionDirection(forward, { x: 0, z: 2 })).toBe('back');
  });

  it('membaca sumber di kiri dan kanan', () => {
    expect(captionDirection(forward, { x: 2, z: 0 })).toBe('right');
    expect(captionDirection(forward, { x: -2, z: 0 })).toBe('left');
  });

  it('memakai batas 45 derajat untuk depan dan belakang', () => {
    // Tepat 45 derajat dari pandangan masih dianggap depan.
    expect(captionDirection(forward, { x: 1, z: -1 })).toBe('front');
    // Sedikit melewati 45 derajat pindah ke samping.
    expect(captionDirection(forward, { x: 1.1, z: -0.9 })).toBe('right');
    // 130 derajat masih samping, tepat 135 derajat pindah ke belakang.
    expect(captionDirection(forward, { x: 1, z: 0.84 })).toBe('right');
    expect(captionDirection(forward, { x: 1, z: 1 })).toBe('back');
  });

  it('mengikuti arah pandangan yang berputar', () => {
    // Menoleh ke timur: sumber di utara kini ada di kiri.
    expect(captionDirection({ x: 1, z: 0 }, { x: 0, z: -2 })).toBe('left');
  });
});
