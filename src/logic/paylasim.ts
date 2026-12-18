// Paylaşım kartları için metin işleri: satırlara bölme ve tebrik metni.
import type { DiniGun } from '../data/diniGunler';
import { DIL, t } from '../metinler';

/**
 * Metni en fazla `karakter` uzunluğunda satırlara böler; kelimeyi bölmez (tek başına sığmayan kelime hariç).
 * `enFazlaSatir` aşılırsa son satır "…" ile biter.
 */
export function satirlaraBol(metin: string, karakter: number, enFazlaSatir = Infinity): string[] {
  const kelimeler = metin.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const satirlar: string[] = [];
  let satir = '';
  for (let k of kelimeler) {
    while (k.length > karakter) {
      if (satir) {
        satirlar.push(satir);
        satir = '';
      }
      satirlar.push(k.slice(0, karakter));
      k = k.slice(karakter);
    }
    if (!satir) satir = k;
    else if (satir.length + 1 + k.length <= karakter) satir += ` ${k}`;
    else {
      satirlar.push(satir);
      satir = k;
    }
  }
  if (satir) satirlar.push(satir);
  if (satirlar.length <= enFazlaSatir) return satirlar;
  const kesik = satirlar.slice(0, enFazlaSatir);
  let son = kesik[kesik.length - 1];
  while (son.length + 1 > karakter && son.includes(' ')) son = son.slice(0, son.lastIndexOf(' '));
  kesik[kesik.length - 1] = `${son.replace(/[\s.,;:!?'"“”-]+$/, '')}…`;
  return kesik;
}

/** "Regaip Kandili" → "Regaip Kandiliniz", "Kadir Gecesi" → "Kadir Geceniz", "Ramazan Bayramı 1. Gün" → "Ramazan Bayramınız". */
export function tebrikAdi(ad: string): string | null {
  const temiz = ad.replace(/\s+\d+\.\s*Gün$/, '').trim();
  if (/Kandili$/.test(temiz)) return temiz.replace(/Kandili$/, 'Kandiliniz');
  if (/Gecesi$/.test(temiz)) return temiz.replace(/Gecesi$/, 'Geceniz');
  if (/Bayramı$/.test(temiz)) return temiz.replace(/Bayramı$/, 'Bayramınız');
  return null;
}

export interface Tebrik {
  baslik: string;
  alt: string;
}

/** O günün tebrik kartı: kandil, mübarek gece ya da bayram; yoksa Cuma; o da değilse null. */
export function gununTebrigi(gunler: readonly DiniGun[], bugun: string, cuma: boolean): Tebrik | null {
  for (const g of gunler) {
    if (g.tarih !== bugun || (g.tur !== 'kandil' && g.tur !== 'bayram')) continue;
    // Türkçe dışında gün adı olduğu gibi kullanılır (Türkçe ekler yalnızca Türkçede).
    const ad = DIL === 'tr' ? tebrikAdi(g.ad) : g.ad.replace(/\s+\d+\.\s*Gün$/, '').trim();
    if (!ad) continue;
    return { baslik: t('tebrik.mubarek', { ad }), alt: t(g.tur === 'bayram' ? 'tebrik.bayramAlt' : 'tebrik.kandilAlt') };
  }
  return cuma ? { baslik: t('tebrik.cuma'), alt: t('tebrik.cumaAlt') } : null;
}
