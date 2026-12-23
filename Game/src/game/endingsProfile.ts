/**
 * Profil ending global yang disimpan di luar slot save.
 *
 * Galeri ending dan New Game Plus tidak boleh bergantung pada state sesi:
 * `gameState.reset()` saat mulai permainan baru (atau reload halaman)
 * menghapus `endingsUnlocked` di memori. Dengan profil ini ending yang sudah
 * pernah dibuka tetap terbaca sesudah reload, dan save lama dimigrasikan
 * sekali saat boot.
 */
const STORAGE_KEY = 'asap.endings.profile';

export class EndingsProfile {
  private unlocked: string[] = [];
  private loaded = false;

  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { unlocked?: unknown };
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.unlocked)) {
        this.unlocked = parsed.unlocked.filter((id): id is string => typeof id === 'string');
      }
    } catch {
      this.unlocked = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ unlocked: this.unlocked }));
    } catch {
      // Storage mati: profil tetap berlaku untuk sesi ini.
    }
  }

  unlock(id: string): void {
    this.load();
    if (!id || this.unlocked.includes(id)) return;
    this.unlocked.push(id);
    this.persist();
  }

  has(id: string): boolean {
    this.load();
    return this.unlocked.includes(id);
  }

  getAll(): string[] {
    this.load();
    return [...this.unlocked];
  }

  /** Gabungkan ending dari save lama (sekali saat boot), tanpa menghapus yang ada. */
  migrate(ids: Iterable<string>): void {
    this.load();
    let changed = false;
    for (const id of ids) {
      if (typeof id === 'string' && id && !this.unlocked.includes(id)) {
        this.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  reset(): void {
    this.load();
    this.unlocked = [];
    this.persist();
  }
}

export const endingsProfile = new EndingsProfile();
