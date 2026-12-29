// Veri modeli. Kaynak: docs/SPEC.md, Bölüm 3.

export type Vakit = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';
export type KazaVakit = Vakit | 'vitir';
export type Mezhep = 'hanefi' | 'safii';

export const VAKITLER: readonly Vakit[] = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'];
export const KAZA_VAKITLERI: readonly KazaVakit[] = [...VAKITLER, 'vitir'];

export type GirisSesi = 'ezan' | 'kisa' | 'titresim' | 'sessiz';
export const GIRIS_SESLERI: readonly GirisSesi[] = ['ezan', 'kisa', 'titresim', 'sessiz'];

export interface Ayarlar {
  kurulumTamam: boolean;
  // Kurulumun bittiği an (ISO). Bundan önce çıkmış vakitler "cevapsız" sayılmaz.
  // SPEC'teki modele eklendi; eski kayıtlarda yoksa ilk açılışta yazılır.
  kurulumZamani?: string;
  konum: { ad: string; enlem: number; boylam: number };
  mezhep: Mezhep;
  ozelGun: { acik: boolean; aydaGun: number };
  baslangic: { yukumlulukAy: string; duzenliAy: string | null }; // 'YYYY-MM', null = henüz başlamadı
  bildirim: {
    vakitler: Record<Vakit, boolean>;
    girisBildirimi: boolean;
    soruDakika: 15 | 30 | 60;
    yatsiSoruSaati: string; // 'HH:mm'
    // Sürüm 1.5: vakit girmeden kaç dk önce haber verilir (0 = kapalı), Ramazan'da sahur hatırlatması
    // (imsaktan kaç dk önce, 0 = kapalı) ve kandil/bayram bildirimleri.
    yaklasmaDakika: 0 | 10 | 15 | 30 | 45;
    sahurDakika: 0 | 30 | 45 | 60;
    diniGunBildirimi: boolean;
    // Sürüm 1.1: vakit girdi bildiriminin sesi.
    girisSesi: GirisSesi;
    // Cuma günü öğleden önce hatırlatma; günlük kaza hedefi tamamlanmadıysa akşam hatırlatma.
    cumaBildirimi: boolean;
    kazaHatirlatma: boolean;
    // Sürüm 1.2: ayın son günü akşam aylık özet hatırlatması.
    aylikOzet: boolean;
    // Sürüm 1.3: sabah günün kartı bildirimi.
    gununBildirimi: boolean;
    // Android: bildirim çubuğunda sıradaki vakit ve geri sayım.
    kaliciVakit: boolean;
    // Sürüm 1.5: Pazar akşamı haftalık özet hatırlatması.
    haftalikOzet: boolean;
  };
  dakikaDuzeltme: Record<Vakit, number>; // -10..+10
  // Günde kaç kaza kılınması hedefleniyor; 0 = hedef yok. Bitiş tarihi tahmini buna göre. (Sürüm 1.3)
  gunlukHedef: number;
  // Sürüm 1.3: bir vakte "Kıldım" deyince tesbihat önerilir.
  tesbihatOner: boolean;
}

export interface KazaDurumu {
  ilkBorc: Record<KazaVakit, number>; // kurulumda hesaplanan
  kalan: Record<KazaVakit, number>;
  // Kaza orucu (gün). Kullanıcı kendisi girer, uygulama hesaplamaz. (Sürüm 1.3)
  oruc: { ilkBorc: number; kalan: number };
}

// Günlük vakit durumu, anahtar 'YYYY-MM-DD'
// 'muaf': özel hal (kadınlar); borca eklenmez, seriyi bozmaz. (Sürüm 1.3)
// Ramazan orucu cevapları, anahtar 'YYYY-MM-DD'. (Sürüm 1.5)
export type RamazanDurumu = Record<string, 'tuttu' | 'tutamadi'>;

export type VakitDurumu = 'kilindi' | 'kilinamadi' | 'cevapsiz' | 'muaf';
export type GunlukDurum = Record<string, Partial<Record<Vakit, VakitDurumu>>>;

export type IslemTuru =
  | 'kaza_kilindi'
  | 'kilinamadi'
  | 'manuel_duzeltme'
  | 'yeniden_hesap'
  | 'geri_alindi'
  | 'oruc_tutuldu'
  | 'oruc_duzeltme'
  | 'oruc_tutulamadi';

export interface Islem {
  id: string;
  zaman: string; // ISO
  tur: IslemTuru;
  vakit?: KazaVakit;
  // 'YYYY-MM-DD'. Günlük vakit durumunu da değiştiren işlemlerde (kılınamadı) dolu;
  // geri alırken o günün durumu da geri alınır. SPEC'teki modele eklendi.
  gun?: string;
  degisim: Partial<Record<KazaVakit, number>>; // kalan üzerindeki etki, ör. { sabah: -1 }
  geriAlinanId?: string;
  // Yalnızca oruç işlemleri: oruç kalanına ve (düzeltmede) oruç başlangıç borcuna etkisi.
  oruc?: number;
  orucIlk?: number;
  // Yalnızca 'yeniden_hesap': önceki başlangıç borcu ve kaza ayarları; geri alınınca bunlar da
  // eski haline döner. SPEC'teki modele eklendi.
  onceki?: { ilkBorc: Record<KazaVakit, number> } & KazaAyarlari;
}

export type KazaAyarlari = Pick<Ayarlar, 'mezhep' | 'ozelGun' | 'baslangic'>;
