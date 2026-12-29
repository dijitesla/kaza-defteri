// Günlük kaza hedefi ve tahmini bitiş tarihi.
import type { Islem } from '../types';
import { donemdeKilinan } from './islemler';

/** Ayarlar'da seçilebilen günlük hedefler; 0 = hedef yok. */
export const HEDEF_SECENEKLERI = [0, 1, 2, 3, 5, 10] as const;

/**
 * Her gün `hedef` kadar kaza kılınırsa son kazanın kılınacağı gün (bugün de sayılır).
 * Hedef yoksa ya da borç bittiyse null.
 */
export function bitisTarihi(kalan: number, hedef: number, bugun: Date): Date | null {
  if (hedef <= 0 || kalan <= 0) return null;
  const gun = Math.ceil(kalan / hedef);
  return new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + gun - 1);
}

/** Bugünkü ilerleme: kılınan, hedef ve hedefe ulaşıldı mı. */
export function hedefIlerlemesi(bugunKilinan: number, hedef: number): { kilinan: number; hedef: number; tamam: boolean } {
  return { kilinan: bugunKilinan, hedef, tamam: hedef > 0 && bugunKilinan >= hedef };
}

/** Gerçek hız en fazla bu kadar günlük kayda bakar. */
export const HIZ_GUN = 30;
/** Yeni kullanıcıda birkaç günlük kayıt yanıltıcı olmasın: hız en az bu kadar güne bölünür. */
export const HIZ_EN_AZ_GUN = 7;
/** Bundan uzak bitiş tarihi gösterilmez (yanıltıcı olur). */
const EN_FAZLA_YIL = 100;

/**
 * Kullanıcının gerçek hızı: son 30 günde (kurulum daha yeniyse kurulumdan beri, en az 7 gün sayılarak)
 * kılınıp geri alınmamış kazaların günlük ortalaması ve bu hızla son kazanın kılınacağı gün.
 * Bu sürede kaza kılınmadıysa ya da borç bittiyse null.
 */
export function gercekHiz(
  islemler: Islem[],
  kalan: number,
  simdi: Date,
  kurulumZamani?: string,
): { gunluk: number; gunSayisi: number; tarih: Date } | null {
  if (kalan <= 0) return null;
  const bugun = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  const yarin = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + 1);
  let gunSayisi = HIZ_GUN;
  const kurulum = kurulumZamani ? Date.parse(kurulumZamani) : NaN;
  if (Number.isFinite(kurulum)) {
    const k = new Date(kurulum);
    const kurulumGunu = new Date(k.getFullYear(), k.getMonth(), k.getDate());
    const gecen = Math.round((yarin.getTime() - kurulumGunu.getTime()) / 86_400_000);
    gunSayisi = Math.min(HIZ_GUN, Math.max(HIZ_EN_AZ_GUN, gecen));
  }
  const bas = new Date(yarin.getFullYear(), yarin.getMonth(), yarin.getDate() - gunSayisi);
  const kilinan = donemdeKilinan(islemler, bas, yarin);
  if (kilinan <= 0) return null;
  const gunluk = kilinan / gunSayisi;
  const gun = Math.ceil(kalan / gunluk);
  if (gun > EN_FAZLA_YIL * 366) return null;
  return { gunluk, gunSayisi, tarih: new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + gun - 1) };
}
