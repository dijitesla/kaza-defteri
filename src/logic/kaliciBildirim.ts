// Bildirim çubuğundaki "sıradaki vakit" listesi: önümüzdeki günlerin vakitleri, saat sırasıyla.
// Yerel modül (modules/kesin-alarm) her vakit girdiğinde sıradakini gösterir.
import { t, VAKIT_ADLARI } from '../metinler';
import type { Ayarlar } from '../types';
import { gunAnahtari, gunEkle, saatMetni } from './tarih';
import { gununVakitleri, type GununVakitleri } from './vakitler';

export interface KaliciSatir {
  zaman: number; // ms
  baslik: string;
  govde: string;
}

const SIRA: readonly (keyof GununVakitleri)[] = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'];
const AD: Record<keyof GununVakitleri, () => string> = {
  imsak: () => t('vakitler.imsak'),
  gunes: () => t('vakitler.gunes'),
  ogle: () => VAKIT_ADLARI.ogle,
  ikindi: () => VAKIT_ADLARI.ikindi,
  aksam: () => VAKIT_ADLARI.aksam,
  yatsi: () => VAKIT_ADLARI.yatsi,
};

export function kaliciListe(ayarlar: Pick<Ayarlar, 'konum' | 'dakikaDuzeltme'>, simdi: Date, gunSayisi = 7): KaliciSatir[] {
  const bugun = gunAnahtari(simdi);
  const liste: KaliciSatir[] = [];
  for (let i = 0; i < gunSayisi; i++) {
    const v = gununVakitleri(ayarlar.konum, gunEkle(bugun, i), ayarlar.dakikaDuzeltme);
    for (const k of SIRA) {
      const zaman = v[k].getTime();
      if (!Number.isFinite(zaman) || zaman <= simdi.getTime()) continue;
      liste.push({ zaman, baslik: t('kalici.baslik', { vakit: AD[k](), saat: saatMetni(v[k]) }), govde: ayarlar.konum.ad });
    }
  }
  return liste.sort((a, b) => a.zaman - b.zaman);
}
