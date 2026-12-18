// Esmaü'l-Hüsna öğrenme: dört seçenekli sorular ve kutu (Leitner) yöntemi. Her esmanın bir seviyesi var;
// doğru cevap seviyeyi yükseltir, yanlış cevap sıfırlar. Seviye ÖGRENILDI'ye ulaşınca esma öğrenilmiş sayılır.
import { ESMA, type Esma } from '../data/esma';
import { gunEkle } from './tarih';

export const OGRENILDI = 3;
export const TUR_SORU = 10;
const SECENEK = 4;

export interface EsmaOgrenDurumu {
  seviye: Record<number, number>; // esma sırası → 0..OGRENILDI
  gunler: Record<string, number>; // 'YYYY-MM-DD' → o gün cevaplanan soru
}

export type SoruTuru = 'anlam' | 'isim'; // isimden anlamı bul / anlamdan ismi bul

export interface Soru {
  esma: Esma;
  tur: SoruTuru;
  secenekler: string[]; // anlam ya da isim
  dogru: number; // doğru seçeneğin indeksi
}

export const bosEsmaDurumu = (): EsmaOgrenDurumu => ({ seviye: {}, gunler: {} });

/** Tohumlu sözde rastgele sayı (aynı tohum aynı soruyu üretir; testte ve yeniden çizimde kararlı). */
function rastgele(tohum: number): () => number {
  let x = tohum >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

/** Sıradaki soru: önce en düşük seviyeli esmalar, aralarında liste sırasıyla; öğrenilenler en sona. */
export function soruOlustur(d: EsmaOgrenDurumu, tohum: number, liste: readonly Esma[] = ESMA): Soru {
  const r = rastgele(tohum);
  const seviye = (e: Esma) => d.seviye[e.sira] ?? 0;
  const enDusuk = Math.min(...liste.map(seviye));
  // Aynı seviyedekilerden ilk birkaçı arasından seç; hep aynı esma gelmesin.
  const adaylar = liste.filter((e) => seviye(e) === enDusuk).slice(0, 5);
  const esma = adaylar[Math.floor(r() * adaylar.length)];
  const tur: SoruTuru = r() < 0.5 ? 'anlam' : 'isim';
  const deger = (e: Esma) => (tur === 'anlam' ? e.anlam : e.ad);
  const yanlislar: string[] = [];
  const havuz = liste.filter((e) => e.sira !== esma.sira);
  while (yanlislar.length < SECENEK - 1 && havuz.length > 0) {
    const e = havuz.splice(Math.floor(r() * havuz.length), 1)[0];
    if (!yanlislar.includes(deger(e)) && deger(e) !== deger(esma)) yanlislar.push(deger(e));
  }
  const dogru = Math.floor(r() * (yanlislar.length + 1));
  const secenekler = [...yanlislar];
  secenekler.splice(dogru, 0, deger(esma));
  return { esma, tur, secenekler, dogru };
}

export function cevapla(d: EsmaOgrenDurumu, sira: number, dogruMu: boolean, gun: string): EsmaOgrenDurumu {
  const eski = d.seviye[sira] ?? 0;
  return {
    seviye: { ...d.seviye, [sira]: dogruMu ? Math.min(OGRENILDI, eski + 1) : 0 },
    gunler: { ...d.gunler, [gun]: (d.gunler[gun] ?? 0) + 1 },
  };
}

export function ogrenilenSayisi(d: EsmaOgrenDurumu): number {
  return Object.values(d.seviye).filter((s) => s >= OGRENILDI).length;
}

/** Art arda çalışılan gün sayısı; bugün henüz çalışılmadıysa dünden sayılır. */
export function calismaSerisi(d: EsmaOgrenDurumu, bugun: string): number {
  let g = (d.gunler[bugun] ?? 0) > 0 ? bugun : gunEkle(bugun, -1);
  let n = 0;
  while ((d.gunler[g] ?? 0) > 0) {
    n++;
    g = gunEkle(g, -1);
  }
  return n;
}

export function esmaDurumunuTamamla(x: unknown): EsmaOgrenDurumu {
  const d = bosEsmaDurumu();
  if (typeof x !== 'object' || x === null) return d;
  const v = x as Partial<EsmaOgrenDurumu>;
  if (v.seviye && typeof v.seviye === 'object') {
    for (const [k, s] of Object.entries(v.seviye)) {
      const sira = Number(k);
      if (Number.isInteger(sira) && sira >= 1 && sira <= 99 && Number.isInteger(s) && s >= 0) d.seviye[sira] = Math.min(OGRENILDI, s);
    }
  }
  if (v.gunler && typeof v.gunler === 'object') {
    for (const [g, n] of Object.entries(v.gunler)) if (/^\d{4}-\d{2}-\d{2}$/.test(g) && Number.isInteger(n) && n > 0) d.gunler[g] = n;
  }
  return d;
}
