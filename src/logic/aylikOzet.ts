// Aylık özet: bir takvim ayında kılınan kaza, günlük vakit cevapları ve seri.
// Hepsi kayıt defterinden (işlemler) ve günlük cevaplardan hesaplanır, ayrıca saklanmaz.
import type { GunlukDurum, Islem, KazaVakit } from '../types';
import { KAZA_VAKITLERI } from '../types';
import { gunTuru } from './rozetler';
import { gunAnahtari } from './tarih';

export interface AyOzeti {
  yil: number;
  ay: number; // 0–11
  kaza: number; // kılınıp geri alınmamış kaza namazı
  kazaVakit: Record<KazaVakit, number>;
  kilindi: number; // "kıldım" işaretlenen günlük vakit
  kilinamadi: number; // "kılamadım" işaretlenen günlük vakit
  tamGun: number; // beş vakti de kılınan gün
  enUzunSeri: number; // ay içindeki en uzun tam gün serisi (özel hal günleri seriyi bozmaz)
  enCokKazaGunu: { gun: string; kaza: number } | null;
}

function ayGunleri(yil: number, ay: number): string[] {
  const n = new Date(yil, ay + 1, 0).getDate();
  return Array.from({ length: n }, (_, i) => gunAnahtari(new Date(yil, ay, i + 1, 12)));
}

/** Bir takvim ayının özeti. */
export function ayOzeti(islemler: Islem[], gunluk: GunlukDurum, yil: number, ay: number): AyOzeti {
  const bas = new Date(yil, ay, 1).getTime();
  const son = new Date(yil, ay + 1, 1).getTime();
  const geriAlinanlar = new Set(islemler.filter((i) => i.tur === 'geri_alindi').map((i) => i.geriAlinanId));
  const kazaVakit = Object.fromEntries(KAZA_VAKITLERI.map((v) => [v, 0])) as Record<KazaVakit, number>;
  const gunlereKaza: Record<string, number> = {};
  let kaza = 0;
  for (const i of islemler) {
    if (i.tur !== 'kaza_kilindi' || geriAlinanlar.has(i.id)) continue;
    const z = Date.parse(i.zaman);
    if (!(z >= bas && z < son)) continue;
    kaza++;
    if (i.vakit) kazaVakit[i.vakit]++;
    const gun = gunAnahtari(new Date(z));
    gunlereKaza[gun] = (gunlereKaza[gun] ?? 0) + 1;
  }

  let kilindi = 0;
  let kilinamadi = 0;
  let tamGun = 0;
  let enUzunSeri = 0;
  let suren = 0;
  for (const gun of ayGunleri(yil, ay)) {
    const d = gunluk[gun];
    if (d) {
      for (const durum of Object.values(d)) {
        if (durum === 'kilindi') kilindi++;
        else if (durum === 'kilinamadi') kilinamadi++;
      }
    }
    const tur = gunTuru(gunluk, gun);
    if (tur === 'tam') {
      tamGun++;
      suren++;
    } else if (tur === 'bozuk') suren = 0;
    enUzunSeri = Math.max(enUzunSeri, suren);
  }

  let enCokKazaGunu: AyOzeti['enCokKazaGunu'] = null;
  for (const [gun, n] of Object.entries(gunlereKaza).sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!enCokKazaGunu || n > enCokKazaGunu.kaza) enCokKazaGunu = { gun, kaza: n };
  }
  return { yil, ay, kaza, kazaVakit, kilindi, kilinamadi, tamGun, enUzunSeri, enCokKazaGunu };
}

/** Ayda hiç kayıt yoksa boştur. */
export function ozetBos(o: AyOzeti): boolean {
  return o.kaza === 0 && o.kilindi === 0 && o.kilinamadi === 0;
}

/**
 * Bu ay ve önceki `aySayisi - 1` ayın özetleri, yeniden eskiye. Bu ay her zaman listededir;
 * önceki aylardan kaydı olmayanlar atlanır.
 */
export function aylikOzetler(islemler: Islem[], gunluk: GunlukDurum, simdi: Date, aySayisi = 6): AyOzeti[] {
  const sonuc: AyOzeti[] = [];
  for (let i = 0; i < aySayisi; i++) {
    const d = new Date(simdi.getFullYear(), simdi.getMonth() - i, 1);
    const o = ayOzeti(islemler, gunluk, d.getFullYear(), d.getMonth());
    if (i === 0 || !ozetBos(o)) sonuc.push(o);
  }
  return sonuc;
}

/** Ayın son günü mü (yerel saat)? */
export function ayinSonGunu(gun: string): boolean {
  const [y, a, g] = gun.split('-').map(Number);
  return new Date(y, a, 0).getDate() === g;
}
