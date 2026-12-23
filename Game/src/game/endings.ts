import { eventBus, GameEvents } from '../core/events.js';
import { gameState } from './state.js';
import { i18n, t } from '../core/i18n.js';
import { assetUrl } from '../core/paths.js';

export interface EndingResult {
  id: string;
  name: string;
  description: string;
  dimasFate: string;
  rudiFate: string;
  joyFound: boolean;
  cukongInvestigated: boolean;
  epilog: string;
  /** Syarat cabang dari endings.json, untuk peta jejak pilihan. */
  requirements?: Record<string, unknown>;
}

export class EndingManager {
  private endings: Map<string, EndingResult> = new Map();
  private currentEnding: string | null = null;
  private evaluated = false;
  private raw: Array<Record<string, unknown>> | null = null;

  constructor() {
    eventBus.on('ending:evaluate', this.evaluateEnding.bind(this));
    eventBus.on('ending:trigger', this.triggerEnding.bind(this));
    i18n.subscribe(() => {
      if (this.raw) this.buildFromRaw();
      else this.rebuildBuiltIn();
    });
  }

  async loadFromData(): Promise<void> {
    if (!this.raw) {
      try {
        const response = await fetch(assetUrl('data/endings.json'));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json() as { endings?: unknown } | unknown[] | null;
        const endingsField = (payload as { endings?: unknown } | null)?.endings;
        const list = (Array.isArray(payload) ? payload : (Array.isArray(endingsField) ? endingsField : [])) as Array<Record<string, unknown>>;
        if (list.length) this.raw = list;
      } catch (error) {
        console.warn('Ending data unavailable, using built-in endings:', error);
      }
    }
    if (this.raw) this.buildFromRaw();
    else this.rebuildBuiltIn();
  }

  private rebuildBuiltIn(): void {
    this.endings.clear();
    this.initializeEndings();
  }

  private buildFromRaw(): void {
    const locale = i18n.getLocale();
    const pick = (item: Record<string, unknown>, base: string): string => {
      const primary = locale === 'en' ? item[`${base}_en`] : item[`${base}_id`];
      const fallback = locale === 'en' ? item[`${base}_id`] : item[`${base}_en`];
      return String(primary ?? fallback ?? '');
    };

    const built: EndingResult[] = (this.raw ?? []).map(item => ({
      id: String(item.id),
      name: pick(item, 'name'),
      description: pick(item, 'description'),
      dimasFate: pick(item, 'dimasFate'),
      rudiFate: pick(item, 'rudiFate'),
      joyFound: !!item.joyFound,
      cukongInvestigated: !!item.cukongInvestigated,
      epilog: pick(item, 'epilog'),
      requirements: (item.requirements && typeof item.requirements === 'object')
        ? item.requirements as Record<string, unknown>
        : {}
    }));

    if (!built.length) return;
    this.endings.clear();
    built.forEach(ending => this.endings.set(ending.id, ending));
  }

  private initializeEndings(): void {
    this.endings.set('ending_1', {
      id: 'ending_1',
      name: t('ending.ending1'),
      description: 'Dimas menolak tawaran Rudi. Hidup sederhana tapi tenang.',
      dimasFate: 'Hidup, bebas dari utang pinjol',
      rudiFate: 'Menghilang dari desa',
      joyFound: true,
      cukongInvestigated: false,
      epilog: 'Dimas dan Raka makan malam bersama. Radio berita menyebut kebakaran di desa sebelah. Dunia tetap berputar.'
    });

    this.endings.set('ending_2', {
      id: 'ending_2',
      name: t('ending.ending2'),
      description: 'Konfrontasi dini tanpa bukti cukup. Dimas lari ke hutan dan tidak kembali.',
      dimasFate: 'Meninggal di hutan (ditemukan warga)',
      rudiFate: 'Tidak tersentuh',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Raka berdiri di pemakaman. Warga bilang Dimas kelelahan dan terjebak kabut. Tidak ada yang tahu kebenarannya.'
    });

    this.endings.set('ending_3', {
      id: 'ending_3',
      name: t('ending.ending3'),
      description: 'Raka menyelamatkan Dimas dan melaporkan. Keadilan terlaksana tapi pahit.',
      dimasFate: 'Dipenjara',
      rudiFate: 'Dicari polisi setelah kesaksian Raka',
      joyFound: true,
      cukongInvestigated: false,
      epilog: 'Dimas di penjara. Raka mengunjungi. Jasad Joy ditemukan. Rudi kabur.'
    });

    this.endings.set('ending_4', {
      id: 'ending_4',
      name: t('ending.ending4'),
      description: 'Raka menyelamatkan Dimas tapi diam. Keduanya bersembunyi dalam rasa bersalah.',
      dimasFate: 'Hidup, bersembunyi',
      rudiFate: 'Lolos',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Dimas dan Raka pergi ke kota lain. Setiap malam Dimas mimpi Joy. Raka tahu tapi diam.'
    });

    this.endings.set('ending_5', {
      id: 'ending_5',
      name: t('ending.ending5'),
      description: 'Raka memilih biarkan. Api memakan Dimas. Balas budi dari arwah Joy.',
      dimasFate: 'Meninggal dalam api',
      rudiFate: 'Lolos',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Api ilusi memakan Dimas. Raka pulang sendirian. Senandung Joy berhenti.'
    });

    this.endings.set('ending_6', {
      id: 'ending_6',
      name: t('ending.ending6'),
      description: 'True Ending. Semua clue terkumpuk, empati penuh, nurani Dimas pulih. Penebusan.',
      dimasFate: 'Dipenjara, menebus (epilog kunjungan)',
      rudiFate: 'Ditangkap lewat kesaksian Dimas',
      joyFound: true,
      cukongInvestigated: true,
      epilog: 'Ruang kunjungan penjara. Ladang tumbuh kembali. Siluet Joy tersenyum lalu hilang. Koran: "Pemilik lahan diperiksa".'
    });

    this.endings.set('ending_7', {
      id: 'ending_7',
      name: t('ending.ending7'),
      description: 'Nurani Dimas pulih di patroli. Dia berhenti dan mengaku sendiri.',
      dimasFate: 'Dipenjara, mengaku sendiri',
      rudiFate: 'Disebut namanya oleh Dimas',
      joyFound: true,
      cukongInvestigated: false,
      epilog: 'Dimas mengakui segalanya di hadapan warga. Joy ditemukan. Rudi tertangkap.'
    });

    this.endings.set('ending_8', {
      id: 'ending_8',
      name: t('ending.ending8'),
      description: 'Keyakinan Raka rendah. Dia pulang ke kota tanpa tahu kebenaran.',
      dimasFate: 'Meninggal di hutan (kabar lewat telepon)',
      rudiFate: 'Lolos',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Raka di kota dapat telepon. Dimas meninggal. Raka tidak pernah tahu mengapa.'
    });

    this.endings.set('ending_9', {
      id: 'ending_9',
      name: t('ending.ending9'),
      description: 'Raka percaya Rudi. Dimas dan Rudi kabur bersama di hari 6.',
      dimasFate: 'Kabur, nasib tidak pasti',
      rudiFate: 'Kabur bersama',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Mobil Rudi melaju malam hari. Dimas di sampingnya. Raka menatap rearview mirror. Asap di ujung jalan.'
    });

    this.endings.set('ending_10', {
      id: 'ending_10',
      name: t('ending.ending10'),
      description: 'Dimas menepati sumpahnya di ladang Joy dan menjaga nuraninya sampai akhir.',
      dimasFate: 'Selamat, dipercaya warga',
      rudiFate: 'Tidak kembali ke desa',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Pagi itu Dimas pulang dengan pita merah di pergelangan. Warga mulai bercerita: ada yang berjaga di ladang Joy setiap malam.'
    });

    // Cadangan saat endings.json gagal dimuat. Bab b21 memanggil ending ini
    // lewat id, jadi harus tetap ada walaupun pengambilan data lokal gagal.
    this.endings.set('ending_11', {
      id: 'ending_11',
      name: t('ending.ending11'),
      description: 'Dimas melewati pintu di lorong bayang dan menghilang dari desa.',
      dimasFate: 'Menghilang dari catatan desa',
      rudiFate: 'Tahu, tapi tidak pernah bercerita',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Pintu itu tertutup lagi saat fajar. Lorongnya tidak pernah ditemukan orang, hanya lilin yang masih berasap.'
    });

    this.endings.set('ending_12', {
      id: 'ending_12',
      name: t('ending.ending12'),
      description: 'Dimas keluar dari lorong tepat sebelum patroli mencapainya. Ia selamat, tapi tahu siapa yang berjaga.',
      dimasFate: 'Selamat, tapi tidak pernah tidur tenang',
      rudiFate: 'Tidak pernah menyebut nama yang melihatnya',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Di pagi hari pintu lorong hilang. Dimas menyimpan kunci yang tidak membuka apa pun.'
    });

    this.endings.set('ending_13', {
      id: 'ending_13',
      name: t('ending.ending13'),
      description: 'Raka menyerahkan rekaman dan memilih mempercayakan cerita kepada orang lain.',
      dimasFate: 'Mendengar semuanya di pagi hari',
      rudiFate: 'Tidak lagi dihubungi',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Pagi itu radio berhenti. Untuk pertama kalinya, Raka tidur tanpa suara.'
    });

    this.endings.set('ending_14', {
      id: 'ending_14',
      name: t('ending.ending14'),
      description: 'Raka menyimpan rekaman untuk dirinya sendiri dan membiarkan pintu mimpi tetap tertutup.',
      dimasFate: 'Tidak pernah tahu isi rekaman itu',
      rudiFate: 'Masih menerima pesan dari Raka',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Rekaman itu tetap di ponsel. Setiap pagi Raka memutarnya sekali, lalu mematikan layar.'
    });

    this.endings.set('ending_15', {
      id: 'ending_15',
      name: t('ending.ending15'),
      description: 'Dimas mengikuti radio sampai akhir dan menemukan siapa yang mengirim kode itu.',
      dimasFate: 'Pulang dengan jawaban yang tidak bisa dibuktikan',
      rudiFate: 'Tidak pernah mengakui apa pun',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Radio balai berhenti tengah malam. Dimas menyimpan kertas berisi empat tanda sampai hari ini.'
    });

    this.endings.set('ending_16', {
      id: 'ending_16',
      name: t('ending.ending16'),
      description: 'Raka melewati pintu cermin dan membiarkan bayangannya tertinggal di kedai.',
      dimasFate: 'Melihat Raka pergi tanpa menjawab',
      rudiFate: 'Tidak pernah menemukan rekaman itu',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Cermin di kedai tetap menyala sampai siang. Pantulan di dalamnya selalu datang setengah detik lebih lambat.'
    });

    this.endings.set('ending_17', {
      id: 'ending_17',
      name: t('ending.ending17'),
      description: 'Dimas berjalan sampai ujung jalan dengan langkah yang sama seperti patroli pagi.',
      dimasFate: 'Pulang sebelum tengah hari',
      rudiFate: 'Tidak pernah muncul lagi di jalan itu',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Ketukan di pos jaga berhenti saat Dimas melewati gerbang. Jalan itu kembali sepi.'
    });

    this.endings.set('ending_18', {
      id: 'ending_18',
      name: t('ending.ending18'),
      description: 'Raka membalas pesan Dimas dan membiarkan kata sandi ponsel lama tetap menjadi rahasia.',
      dimasFate: 'Menerima balasan sebelum siang',
      rudiFate: 'Masih mengantar pesan untuk keduanya',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Kedai kembali ramai. Raka menghapus kata sandi itu dari ponsel lamanya.'
    });

    this.endings.set('ending_19', {
      id: 'ending_19',
      name: t('ending.ending19'),
      description: 'Dimas tinggal mendengarkan lagu pagi sampai selesai sebelum pulang.',
      dimasFate: 'Pulang dengan lagu yang masih terngiang',
      rudiFate: 'Tidak pernah masuk ke balai lagi',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Panel sinyal balai tidak pernah mati lagi setelah hari itu.'
    });

    this.endings.set('ending_20', {
      id: 'ending_20',
      name: t('ending.ending20'),
      description: 'Raka melewati pintu terakhir lorong tepat saat langkah di belakangnya berhenti.',
      dimasFate: 'Menunggu di ujung jalan',
      rudiFate: 'Tidak pernah mengikuti sampai pintu',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Lorong bayang mengering saat fajar. Raka tidak pernah kembali ke sana.'
    });

    this.endings.set('ending_21', {
      id: 'ending_21',
      name: t('ending.ending21'),
      description: 'Raka tinggal di gang belakang kedai dan tidak pernah membalas pesan Dimas.',
      dimasFate: 'Menunggu balasan yang tidak pernah datang',
      rudiFate: 'Tidak pernah menemukan Raka di gang itu',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Gang belakang kedai tetap sepi. Pesan di ponsel lama itu tidak pernah terbaca.'
    });

    this.endings.set('ending_22', {
      id: 'ending_22',
      name: t('ending.ending22'),
      description: 'Dimas berhenti di tepi hutan saat fajar dan tidak pernah pulang ke rumah.',
      dimasFate: 'Tinggal di tepi hutan sampai pagi berikutnya',
      rudiFate: 'Tidak pernah menemuinya di jalan pulang',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Tepi hutan tetap terang saat semua orang sudah pulang. Langkah itu berhenti di sana.'
    });

    this.endings.set('ending_23', {
      id: 'ending_23',
      name: t('ending.ending23'),
      description: 'Dimas tinggal di gubuk belakang dan mendengarkan radio kedua sampai lagu pagi selesai.',
      dimasFate: 'Tidak pernah kembali ke jalan setelah lagu itu habis',
      rudiFate: 'Tidak pernah menemukannya di belakang balai',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Radio gubuk itu berhenti di tengah lagu. Kode yang sama tidak lagi berputar di kepala siapa pun.'
    });

    this.endings.set('ending_24', {
      id: 'ending_24',
      name: t('ending.ending24'),
      description: 'Dimas tinggal di Ladang Joy mendengarkan lagu pagi dari radio balai dan tidak menyeberang ke hutan.',
      dimasFate: 'Berdiri di ladang sampai panas naik',
      rudiFate: 'Tidak pernah melihatnya di tepi hutan',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Ladang Joy tetap basah oleh embun. Lagu dari balai terdengar semakin jauh.'
    });

    this.endings.set('ending_25', {
      id: 'ending_25',
      name: t('ending.ending25'),
      description: 'Raka terus memutar lewat jalan desa dan tidak pernah melewati pintu cermin kedai.',
      dimasFate: 'Menunggu Raka yang tidak pernah sampai di jalan desa',
      rudiFate: 'Tidak pernah melihatnya memutar dari kedai',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Jalan desa tetap kosong. Pantulan di kaca kedai tidak lagi terlambat setengah detik.'
    });

    this.endings.set('ending_26', {
      id: 'ending_26',
      name: t('ending.ending26'),
      description: 'Dimas tinggal di jalan hutan kecil dan tidak pernah keluar ke jalan desa.',
      dimasFate: 'Berjalan memutar sampai jejaknya sendiri hilang',
      rudiFate: 'Tidak pernah mengikutinya masuk ke hutan kecil',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Pepohonan hutan kecil menutup kembali jalan itu. Ketukan pos tidak lagi terdengar dari belakang.'
    });

    this.endings.set('ending_27', {
      id: 'ending_27',
      name: t('ending.ending27'),
      description: 'Raka tetap menunggu di tepi hutan dan tidak pernah kembali ke lorong atau jalan desa.',
      dimasFate: 'Mencarinya di tepi hutan sampai sore',
      rudiFate: 'Tidak pernah menemuinya menunggu di tepi',
      joyFound: false,
      cukongInvestigated: false,
      epilog: 'Tepi hutan menunggu lebih lama dari siapa pun. Langkah yang berhenti di sana tidak pernah datang lagi.'
    });
  }

  evaluateEnding(): EndingResult | null {
    if (this.evaluated) return this.getCurrentEnding();

    const vars = gameState.get('variables');
    const flags = gameState.get('flags');
    let ending: EndingResult | null = null;

    if (!vars.terimaRudi) {
      ending = this.endings.get('ending_1')!;
    } else if (vars.konfrontasiDini && vars.investigasi < 4) {
      ending = this.endings.get('ending_2')!;
    } else if (flags.percayaRudi && vars.percayaDimas <= 1) {
      ending = this.endings.get('ending_9')!;
    } else if (flags.b10alt_sumpah && vars.nurani >= 2) {
      ending = this.endings.get('ending_10')!;
    } else if (vars.nurani >= 2 && flags.b17_confess) {
      ending = this.endings.get('ending_7')!;
    } else {
      const keyakinan = vars.keyakinan;
      if (keyakinan < 4 && flags.b18_goHome) {
        ending = this.endings.get('ending_8')!;
      } else {
        switch (vars.b20Pilihan) {
          case 'biarkan':
            ending = this.endings.get('ending_5')!;
            break;
          case 'diam':
            ending = this.endings.get('ending_4')!;
            break;
          case 'selamatkan_lapor':
            if (vars.terimaRudi && vars.investigasi === 7 && vars.empatiB15 && vars.nurani >= 3) {
              ending = this.endings.get('ending_6')!;
            } else {
              ending = this.endings.get('ending_3')!;
            }
            break;
        }
      }
    }

    if (ending) {
      this.currentEnding = ending.id;
      this.evaluated = true;
      gameState.unlockEnding(ending.id);
      eventBus.emit(GameEvents.ENDING_REACHED, { ending: ending });
    }

    return ending;
  }

  private triggerEnding(endingId: string): void {
    const ending = this.endings.get(endingId);
    if (ending) {
      this.currentEnding = endingId;
      gameState.unlockEnding(endingId);
      eventBus.emit(GameEvents.ENDING_REACHED, { ending });
    }
  }

  getCurrentEnding(): EndingResult | null {
    if (this.currentEnding) {
      return this.endings.get(this.currentEnding) || null;
    }
    return null;
  }

  getEnding(id: string): EndingResult | undefined {
    return this.endings.get(id);
  }

  getAllEndings(): EndingResult[] {
    return Array.from(this.endings.values());
  }

  getUnlockedEndings(): EndingResult[] {
    return this.getAllEndings().filter(e => gameState.hasEnding(e.id));
  }

  reset(): void {
    this.currentEnding = null;
    this.evaluated = false;
  }

  serialize(): { currentEnding: string | null; evaluated: boolean } {
    return {
      currentEnding: this.currentEnding,
      evaluated: this.evaluated
    };
  }

  deserialize(data: unknown): void {
    const saved = data as { currentEnding?: string | null; evaluated?: boolean } | null | undefined;
    this.currentEnding = saved?.currentEnding ?? null;
    this.evaluated = saved?.evaluated ?? false;
  }
}

export const endingManager = new EndingManager();