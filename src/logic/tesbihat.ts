// Namaz sonrası tesbihat kaydı: hangi gün kaç tesbihat tamamlandı. Seri ve bugünkü sayı buradan hesaplanır.
import { gunEkle } from './tarih';

export type TesbihatGunluk = Record<string, number>; // 'YYYY-MM-DD' → tamamlanan tesbihat
const SAKLANAN_GUN = 400;
const GUN = /^\d{4}-\d{2}-\d{2}$/;

export function tesbihatEkle(d: TesbihatGunluk, gun: string): TesbihatGunluk {
  const yeni: TesbihatGunluk = { ...d, [gun]: (d[gun] ?? 0) + 1 };
  const gunler = Object.keys(yeni).sort();
  for (const eski of gunler.slice(0, Math.max(0, gunler.length - SAKLANAN_GUN))) delete yeni[eski];
  return yeni;
}

export const bugunkuTesbihat = (d: TesbihatGunluk, gun: string): number => d[gun] ?? 0;

/** Art arda tesbihat yapılan gün sayısı. Bugün henüz yapılmadıysa dünden geriye sayılır. */
export function tesbihatSerisi(d: TesbihatGunluk, bugun: string): number {
  let g = (d[bugun] ?? 0) > 0 ? bugun : gunEkle(bugun, -1);
  let n = 0;
  while ((d[g] ?? 0) > 0) {
    n++;
    g = gunEkle(g, -1);
  }
  return n;
}

/** Kayıtlardaki en uzun art arda tesbihat serisi. */
export function enUzunTesbihatSerisi(d: TesbihatGunluk): number {
  const gunler = Object.keys(d).filter((g) => d[g] > 0).sort();
  let enUzun = 0;
  let suren = 0;
  let onceki: string | null = null;
  for (const g of gunler) {
    suren = onceki && gunEkle(onceki, 1) === g ? suren + 1 : 1;
    enUzun = Math.max(enUzun, suren);
    onceki = g;
  }
  return enUzun;
}

/** Kayıttan okunan veriyi doğrular. */
export function tesbihatGunlugunuTamamla(x: unknown): TesbihatGunluk {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return {};
  const d: TesbihatGunluk = {};
  for (const [g, n] of Object.entries(x)) {
    if (GUN.test(g) && typeof n === 'number' && Number.isInteger(n) && n > 0) d[g] = n;
  }
  return d;
}
