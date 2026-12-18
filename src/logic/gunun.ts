// Günün kartı: her gün sırayla bir ayet, hadis, dua ya da esma. İçerik uygulamadaki verilerden gelir;
// yeni metin eklenmez. Aynı gün içinde (ana ekranda, bildirimde, paylaşımda) aynı içerik seçilir.
import { DUALAR } from '../data/dualar';
import { ESMA } from '../data/esma';
import { HADISLER } from '../data/hadisler';
import { KURAN_DUALARI, SURELER, type Sure } from '../data/sureler';
import { t } from '../metinler';
import { gunNumarasi } from './hadis';

export type GununTuru = 'ayet' | 'hadis' | 'dua' | 'esma';
export const GUNUN_SIRASI: readonly GununTuru[] = ['ayet', 'hadis', 'dua', 'esma'];

export interface GununIcerigi {
  tur: GununTuru;
  baslik?: string; // sure, dua ya da esma adı
  arapca?: string;
  okunus?: string;
  metin: string; // meal, hadis metni, dua anlamı ya da esmanın anlamı
  kaynak: string;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** "Kur'an-ı Kerim, 2:285-286" */
export function ayetKaynagi(s: Sure): string {
  const ilk = s.ayetler[0].no;
  const son = s.ayetler[s.ayetler.length - 1].no;
  return t('gunun.ayetKaynak', { ref: `${s.sure}:${ilk}${son !== ilk ? `-${son}` : ''}` });
}

/** Sure ya da ayet grubu tek kart: mealler arka arkaya. */
export function ayetIcerigi(s: Sure): GununIcerigi {
  const meal = s.ayetler
    .map((a) => a.meal.trim().replace(/[.,;:]*$/, ''))
    .join('. ')
    .concat('.');
  return { tur: 'ayet', baslik: s.ad, metin: meal, kaynak: ayetKaynagi(s) };
}

export const AYET_KARTLARI: readonly Sure[] = [...SURELER, ...KURAN_DUALARI];

export function gununIcerigi(simdi: Date): GununIcerigi {
  const n = gunNumarasi(simdi);
  const tur = GUNUN_SIRASI[mod(n, GUNUN_SIRASI.length)];
  const k = Math.floor(n / GUNUN_SIRASI.length);
  switch (tur) {
    case 'ayet':
      return ayetIcerigi(AYET_KARTLARI[mod(k, AYET_KARTLARI.length)]);
    case 'hadis': {
      // Ana ekrandaki saatlik hadisten farklı bir sırayla.
      const h = HADISLER[mod(k * 7 + 3, HADISLER.length)];
      return { tur, metin: h.metin, kaynak: h.kaynak };
    }
    case 'dua': {
      const d = DUALAR[mod(k, DUALAR.length)];
      return { tur, baslik: d.ad, okunus: d.okunus, metin: d.anlam, kaynak: d.kaynak };
    }
    case 'esma': {
      const e = ESMA[mod(k, ESMA.length)];
      return { tur, baslik: e.ad, arapca: e.arapca, metin: e.anlam, kaynak: t('rehber.esma') };
    }
  }
}

/** Metni kelime ortasında kesmeden kısaltır. */
export function kisalt(metin: string, enFazla: number): string {
  const m = metin.replace(/\s+/g, ' ').trim();
  if (m.length <= enFazla) return m;
  const kesik = m.slice(0, enFazla - 1);
  const bosluk = kesik.lastIndexOf(' ');
  return `${(bosluk > enFazla * 0.6 ? kesik.slice(0, bosluk) : kesik).replace(/[\s.,;:!?'"“”-]+$/, '')}…`;
}
