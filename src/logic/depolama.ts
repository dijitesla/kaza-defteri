// Depolama katmanı. AsyncStorage dışarıdan verilir, böylece testte bellek içi depo kullanılabilir.
import { GIRIS_SESLERI, type GirisSesi } from '../types';
import type { Ayarlar, GunlukDurum, Islem, KazaDurumu, KazaVakit, RamazanDurumu } from '../types';
import { zikriTamamla, type ZikirDurumu } from './zikir';
import { puanDurumunuTamamla, type PuanDurumu } from './puanIstegi';
import { teravihiTamamla, type TeravihDurumu } from './teravih';
import { hatmiTamamla, type HatimDurumu } from './hatim';
import { tesbihatGunlugunuTamamla, type TesbihatGunluk } from './tesbihat';
import { esmaDurumunuTamamla, type EsmaOgrenDurumu } from './esmaOgren';

/** AsyncStorage'ın kullandığımız kısmı. */
export interface Depo {
  getItem(anahtar: string): Promise<string | null>;
  setItem(anahtar: string, deger: string): Promise<void>;
  removeItem(anahtar: string): Promise<void>;
}

export const ANAHTAR = {
  ayarlar: 'kd:ayarlar',
  kaza: 'kd:kaza',
  gunluk: 'kd:gunluk',
  islemler: 'kd:islemler',
  zikir: 'kd:zikir',
  ramazan: 'kd:ramazan',
  puan: 'kd:puan',
  teravih: 'kd:teravih',
  hatim: 'kd:hatim',
  tesbihat: 'kd:tesbihat',
  esma: 'kd:esma',
} as const;

export const ISLEM_SINIRI = 2000;

const sifirKaza = (): Record<KazaVakit, number> => ({
  sabah: 0,
  ogle: 0,
  ikindi: 0,
  aksam: 0,
  yatsi: 0,
  vitir: 0,
});

export function varsayilanAyarlar(): Ayarlar {
  return {
    kurulumTamam: false,
    konum: { ad: '', enlem: 0, boylam: 0 },
    mezhep: 'hanefi',
    ozelGun: { acik: false, aydaGun: 7 },
    baslangic: { yukumlulukAy: '', duzenliAy: null },
    bildirim: {
      vakitler: { sabah: true, ogle: true, ikindi: true, aksam: true, yatsi: true },
      girisBildirimi: true,
      soruDakika: 30,
      yatsiSoruSaati: '23:00',
      yaklasmaDakika: 15,
      sahurDakika: 45,
      diniGunBildirimi: true,
      girisSesi: 'ezan',
      cumaBildirimi: true,
      kazaHatirlatma: true,
      aylikOzet: true,
      gununBildirimi: true,
      kaliciVakit: true,
      haftalikOzet: true,
    },
    dakikaDuzeltme: { sabah: 0, ogle: 0, ikindi: 0, aksam: 0, yatsi: 0 },
    gunlukHedef: 0,
    tesbihatOner: true,
  };
}

export function varsayilanKaza(): KazaDurumu {
  return { ilkBorc: sifirKaza(), kalan: sifirKaza(), oruc: { ilkBorc: 0, kalan: 0 } };
}

const nesneMi = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/** Kayıtlı ayarları varsayılanlarla birleştirir; sonradan eklenen alanlar varsayılan değer alır. */
export function ayarlariTamamla(kayitli: unknown): Ayarlar {
  const v = varsayilanAyarlar();
  if (!nesneMi(kayitli)) return v;
  const k = kayitli as Partial<Ayarlar>;
  const bildirim = nesneMi(k.bildirim) ? k.bildirim : undefined;
  return {
    ...v,
    ...k,
    gunlukHedef: gunSayisi(k.gunlukHedef),
    tesbihatOner: typeof k.tesbihatOner === 'boolean' ? k.tesbihatOner : v.tesbihatOner,
    konum: { ...v.konum, ...(nesneMi(k.konum) ? k.konum : {}) },
    ozelGun: { ...v.ozelGun, ...(nesneMi(k.ozelGun) ? k.ozelGun : {}) },
    baslangic: { ...v.baslangic, ...(nesneMi(k.baslangic) ? k.baslangic : {}) },
    bildirim: {
      ...v.bildirim,
      ...(bildirim ?? {}),
      vakitler: {
        ...v.bildirim.vakitler,
        ...(nesneMi(bildirim?.vakitler) ? bildirim.vakitler : {}),
      },
      girisSesi: GIRIS_SESLERI.includes(bildirim?.girisSesi as GirisSesi)
        ? (bildirim!.girisSesi as GirisSesi)
        : v.bildirim.girisSesi,
    },
    dakikaDuzeltme: {
      ...v.dakikaDuzeltme,
      ...(nesneMi(k.dakikaDuzeltme) ? k.dakikaDuzeltme : {}),
    },
  };
}

const gunSayisi = (x: unknown) => (typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : 0);

/** Oruç borcu kaydı; eksik ya da bozuksa sıfır. */
export function orucuTamamla(x: unknown): KazaDurumu['oruc'] {
  if (!nesneMi(x)) return { ilkBorc: 0, kalan: 0 };
  return { ilkBorc: gunSayisi(x.ilkBorc), kalan: gunSayisi(x.kalan) };
}

export function kazayiTamamla(kayitli: unknown): KazaDurumu {
  const v = varsayilanKaza();
  if (!nesneMi(kayitli)) return v;
  const k = kayitli as Partial<KazaDurumu>;
  return {
    ilkBorc: { ...v.ilkBorc, ...(nesneMi(k.ilkBorc) ? k.ilkBorc : {}) },
    kalan: { ...v.kalan, ...(nesneMi(k.kalan) ? k.kalan : {}) },
    oruc: orucuTamamla(k.oruc),
  };
}

/** Ramazan orucu kayıtları; geçersiz girdiler atılır. */
export function ramazaniTamamla(x: unknown): RamazanDurumu {
  if (!nesneMi(x)) return {};
  const r: RamazanDurumu = {};
  for (const [gun, c] of Object.entries(x)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(gun) && (c === 'tuttu' || c === 'tutamadi')) r[gun] = c;
  }
  return r;
}

/** En yeni ISLEM_SINIRI kaydı tutar (liste eskiden yeniye sıralıdır). */
export function islemleriKirp(islemler: Islem[]): Islem[] {
  return islemler.length > ISLEM_SINIRI ? islemler.slice(-ISLEM_SINIRI) : islemler;
}

function jsonCoz(metin: string | null): unknown {
  if (metin == null) return undefined;
  try {
    return JSON.parse(metin);
  } catch {
    return undefined;
  }
}

export function depolamaOlustur(depo: Depo) {
  const oku = async (anahtar: string) => jsonCoz(await depo.getItem(anahtar));
  const yaz = (anahtar: string, deger: unknown) => depo.setItem(anahtar, JSON.stringify(deger));

  return {
    async ayarlariOku(): Promise<Ayarlar> {
      return ayarlariTamamla(await oku(ANAHTAR.ayarlar));
    },
    ayarlariYaz(ayarlar: Ayarlar): Promise<void> {
      return yaz(ANAHTAR.ayarlar, ayarlar);
    },

    async kazaOku(): Promise<KazaDurumu> {
      return kazayiTamamla(await oku(ANAHTAR.kaza));
    },
    kazaYaz(kaza: KazaDurumu): Promise<void> {
      return yaz(ANAHTAR.kaza, kaza);
    },

    async gunlukOku(): Promise<GunlukDurum> {
      const g = await oku(ANAHTAR.gunluk);
      return nesneMi(g) ? (g as GunlukDurum) : {};
    },
    gunlukYaz(gunluk: GunlukDurum): Promise<void> {
      return yaz(ANAHTAR.gunluk, gunluk);
    },

    /** Eskiden yeniye sıralı işlem listesi. */
    async islemleriOku(): Promise<Islem[]> {
      const l = await oku(ANAHTAR.islemler);
      return Array.isArray(l) ? (l as Islem[]) : [];
    },
    islemleriYaz(islemler: Islem[]): Promise<void> {
      return yaz(ANAHTAR.islemler, islemleriKirp(islemler));
    },

    async ramazanOku(): Promise<RamazanDurumu> {
      return ramazaniTamamla(await oku(ANAHTAR.ramazan));
    },
    ramazanYaz(ramazan: RamazanDurumu): Promise<void> {
      return yaz(ANAHTAR.ramazan, ramazan);
    },

    async zikirOku(): Promise<ZikirDurumu> {
      return zikriTamamla(await oku(ANAHTAR.zikir));
    },
    zikirYaz(zikir: ZikirDurumu): Promise<void> {
      return yaz(ANAHTAR.zikir, zikir);
    },

    async teravihOku(): Promise<TeravihDurumu> {
      return teravihiTamamla(await oku(ANAHTAR.teravih));
    },
    teravihYaz(teravih: TeravihDurumu): Promise<void> {
      return yaz(ANAHTAR.teravih, teravih);
    },

    async hatimOku(): Promise<HatimDurumu> {
      return hatmiTamamla(await oku(ANAHTAR.hatim));
    },
    hatimYaz(hatim: HatimDurumu): Promise<void> {
      return yaz(ANAHTAR.hatim, hatim);
    },
    async tesbihatOku(): Promise<TesbihatGunluk> {
      return tesbihatGunlugunuTamamla(await oku(ANAHTAR.tesbihat));
    },
    tesbihatYaz(d: TesbihatGunluk): Promise<void> {
      return yaz(ANAHTAR.tesbihat, d);
    },
    async esmaOku(): Promise<EsmaOgrenDurumu> {
      return esmaDurumunuTamamla(await oku(ANAHTAR.esma));
    },
    esmaYaz(d: EsmaOgrenDurumu): Promise<void> {
      return yaz(ANAHTAR.esma, d);
    },

    async puanOku(): Promise<PuanDurumu> {
      return puanDurumunuTamamla(await oku(ANAHTAR.puan));
    },
    puanYaz(puan: PuanDurumu): Promise<void> {
      return yaz(ANAHTAR.puan, puan);
    },

    async hepsiniSil(): Promise<void> {
      for (const a of Object.values(ANAHTAR)) await depo.removeItem(a);
    },
  };
}

export type Depolama = ReturnType<typeof depolamaOlustur>;
