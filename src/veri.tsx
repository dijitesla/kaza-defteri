// Uygulama verisi: yükleme, ekranlara dağıtma ve her değişiklikte depolamaya yazma.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { bildirimleriPlanla } from './bildirimler';
import { widgetiYenile } from './widget/guncelle';
import { depolama } from './depolama';
import { bildirimCevabi, kazaBildirimiCevabi } from './logic/bildirimPlani';
import type { HesapGirdisi } from './logic/kazaHesap';
import { cevabiKaldir, ozelHalGunu } from './logic/gunluk';
import * as islem from './logic/islemler';
import type { Ayarlar, GunlukDurum, Islem, KazaDurumu, KazaVakit, RamazanDurumu, Vakit } from './types';

export interface Veri {
  ayarlar: Ayarlar;
  kaza: KazaDurumu;
  gunluk: GunlukDurum;
  islemler: Islem[];
  ramazan: RamazanDurumu;
}

interface VeriIslemleri {
  veri: Veri;
  /** Kurulumun sonunda ayarları ve borcu kaydeder, uygulamayı sekmelere geçirir. */
  kurulumTamamla: (v: { ayarlar: Ayarlar; kaza: KazaDurumu }) => Promise<void>;
  /** Kaza kılındı. Kaydedilen işlemin kimliğini döner (geri al için); kalan 0 ise null. */
  kazaKil: (vakit: KazaVakit) => string | null;
  /** Günün vaktine cevap. "Kılamadım" ise oluşan işlemin kimliğini döner. */
  vakitCevapla: (gun: string, vakit: Vakit, cevap: 'kilindi' | 'kilinamadi' | 'muaf') => string | null;
  /** "Kıldım" işaretini kaldırır (borcu değiştirmez). */
  cevapKaldir: (gun: string, vakit: Vakit) => void;
  /** Günü özel hal günü olarak işaretler ya da işareti kaldırır (borcu değiştirmez). */
  ozelHal: (gun: string, acik: boolean) => void;
  /** Bir gün kaza orucu tutuldu. İşlem kimliğini döner; kalan 0 ise null. */
  orucTut: () => string | null;
  /** Ramazan orucu cevabı. "Tutamadım" ise oluşan işlemin kimliğini döner. */
  ramazanCevapla: (gun: string, cevap: 'tuttu' | 'tutamadi') => string | null;
  /** Oruç borcunu girilen sayıya ayarlar. Değişiklik yoksa false. */
  orucDuzelt: (yeniKalan: number) => boolean;
  /** Son işlemi geri alır; beklenenId verilirse yalnızca o işlem sıradaysa. */
  geriAl: (beklenenId?: string) => boolean;
  /** Bildirim düğmesi cevabını kaydeder (zaten cevaplanmış vakit için bir şey yapmaz). */
  /** Bildirim düğmesi cevabını kaydeder. Kaza hatırlatmasından kaza kılındıysa vakti döner. */
  bildirimCevabiIsle: (bildirimVerisi: unknown, eylem: string) => KazaVakit | null;
  /** Bildirimleri iptal edip yeniden planlar. */
  bildirimleriYenile: () => void;
  /** Ayarları değiştirir, kaydeder ve bildirimleri yeniden planlar. */
  ayarlariGuncelle: (degistir: (a: Ayarlar) => Ayarlar) => void;
  /** Başlangıç bilgileri değişti: borç yeniden hesaplanır (kılınanlar korunur). */
  yenidenHesapla: (girdi: HesapGirdisi) => void;
  /** Kalan sayıları elle düzeltir. Değişiklik yoksa false. */
  kazaDuzelt: (yeniKalan: Record<KazaVakit, number>) => boolean;
  /** Yedekteki veriyi mevcut verinin yerine yazar. */
  yedektenYukle: (v: Veri) => Promise<void>;
}

const VeriBaglami = createContext<VeriIslemleri | null>(null);

export function useVeri(): VeriIslemleri {
  const v = useContext(VeriBaglami);
  if (!v) throw new Error('useVeri, VeriSaglayici içinde kullanılmalı');
  return v;
}

const yeniId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

async function veriYukle(): Promise<Veri> {
  const [ayarlar, kaza, gunluk, islemler, ramazan] = await Promise.all([
    depolama.ayarlariOku(),
    depolama.kazaOku(),
    depolama.gunlukOku(),
    depolama.islemleriOku(),
    depolama.ramazanOku(),
  ]);
  // Aşama 2'de kurulan cihazlarda kurulum zamanı yok: bu andan itibaren sayılır.
  if (ayarlar.kurulumTamam && !ayarlar.kurulumZamani) {
    ayarlar.kurulumZamani = new Date().toISOString();
    await depolama.ayarlariYaz(ayarlar);
  }
  return { ayarlar, kaza, gunluk, islemler, ramazan };
}

/**
 * Depolama okuması başarısız olursa birkaç kez yeniden dener. Varsayılan veriyle devam ETMEZ:
 * aksi halde kurulum yeniden açılır ve kullanıcının kayıtlı verisinin üzerine yazılabilirdi.
 */
async function yuklemeyiDene(deneme = 0): Promise<Veri> {
  try {
    return await veriYukle();
  } catch (e) {
    if (deneme >= 4) throw e;
    await new Promise((r) => setTimeout(r, 300 * (deneme + 1)));
    return yuklemeyiDene(deneme + 1);
  }
}

/**
 * Arka planda yazma. Bir yazma başarısız olursa bir kez daha denenir; bellekteki veri doğru kalır
 * ve bir sonraki değişiklikte tamamı yeniden yazılır.
 */
function yaz(islem: () => Promise<void>): void {
  islem().catch(() => {
    setTimeout(() => islem().catch(() => {}), 500);
  });
}

const widgetVerisiAl = (v: Veri) => ({ kurulumTamam: v.ayarlar.kurulumTamam, kaza: v.kaza, islemler: v.islemler });

export function VeriSaglayici({ children }: { children: (hazir: boolean) => ReactNode }) {
  const [veri, setVeri] = useState<Veri | null>(null);
  const son = useRef<Veri | null>(null);

  const bildirimleriYenile = useCallback(() => {
    const v = son.current;
    if (v) {
      bildirimleriPlanla(v.ayarlar, v.gunluk, v.islemler);
      widgetiYenile(widgetVerisiAl(v));
    }
  }, []);

  useEffect(() => {
    yuklemeyiDene().then((v) => {
      son.current = v;
      setVeri(v);
      bildirimleriYenile(); // her açılışta (SPEC 6.3)
    });
    const abonelik = AppState.addEventListener('change', (durum) => {
      if (durum === 'active') bildirimleriYenile();
    });
    return () => abonelik.remove();
  }, [bildirimleriYenile]);

  /** Borç verisini günceller ve yazar. */
  const uygula = useCallback((yeni: islem.VeriDurumu) => {
    const onceki = son.current!;
    const v: Veri = { ...onceki, ...yeni };
    son.current = v;
    setVeri(v);
    if (yeni.ayarlar !== onceki.ayarlar) yaz(() => depolama.ayarlariYaz(yeni.ayarlar));
    if (yeni.kaza !== onceki.kaza) yaz(() => depolama.kazaYaz(yeni.kaza));
    if (yeni.gunluk !== onceki.gunluk) yaz(() => depolama.gunlukYaz(yeni.gunluk));
    if (yeni.islemler !== onceki.islemler) yaz(() => depolama.islemleriYaz(yeni.islemler));
    if (yeni.ramazan && yeni.ramazan !== onceki.ramazan) yaz(() => depolama.ramazanYaz(yeni.ramazan!));
    // Cevaplanan vaktin sorusu iptal olur; geri alınan cevabın sorusu yeniden planlanır.
    // Kaza hedefi varsa kılınan kaza, akşamki hedef hatırlatmasını etkiler.
    const kazaDegisti = yeni.islemler !== onceki.islemler && v.ayarlar.gunlukHedef > 0;
    if (yeni.gunluk !== onceki.gunluk || yeni.ayarlar !== onceki.ayarlar || kazaDegisti) {
      bildirimleriPlanla(v.ayarlar, v.gunluk, v.islemler);
    }
    // Vakit widget'ı ayara, kaza widget'ı borca bağlı; yazma bitmeden güncel veriyle çizilir.
    if (yeni.ayarlar !== onceki.ayarlar || yeni.kaza !== onceki.kaza || yeni.islemler !== onceki.islemler) {
      widgetiYenile(widgetVerisiAl(v));
    }
  }, []);

  const kurulumTamamla = useCallback(async (k: { ayarlar: Ayarlar; kaza: KazaDurumu }) => {
    // Önce borç, sonra kurulumTamam içeren ayarlar: yarıda kesilirse kurulum yeniden açılır.
    await depolama.kazaYaz(k.kaza);
    await depolama.ayarlariYaz(k.ayarlar);
    const v: Veri = { ...son.current!, ayarlar: k.ayarlar, kaza: k.kaza };
    son.current = v;
    setVeri(v);
    bildirimleriPlanla(v.ayarlar, v.gunluk, v.islemler);
    widgetiYenile(widgetVerisiAl(v));
  }, []);

  const kazaKil = useCallback(
    (vakit: KazaVakit) => {
      const id = yeniId();
      const yeni = islem.kazaKil(son.current!, vakit, new Date(), id);
      if (!yeni) return null;
      uygula(yeni);
      return id;
    },
    [uygula],
  );

  const vakitCevapla = useCallback(
    (gun: string, vakit: Vakit, cevap: 'kilindi' | 'kilinamadi' | 'muaf') => {
      const id = yeniId();
      uygula(islem.vakitCevapla(son.current!, gun, vakit, cevap, new Date(), id));
      return cevap === 'kilinamadi' ? id : null;
    },
    [uygula],
  );

  const ozelHal = useCallback(
    (gun: string, acik: boolean) => uygula({ ...son.current!, gunluk: ozelHalGunu(son.current!.gunluk, gun, acik) }),
    [uygula],
  );

  const cevapKaldir = useCallback(
    (gun: string, vakit: Vakit) => {
      const gunluk = cevabiKaldir(son.current!.gunluk, gun, vakit);
      if (gunluk !== son.current!.gunluk) uygula({ ...son.current!, gunluk });
    },
    [uygula],
  );

  const ramazanCevapla = useCallback(
    (gun: string, cevap: 'tuttu' | 'tutamadi') => {
      const id = yeniId();
      const yeni = islem.ramazanCevapla(son.current!, gun, cevap, new Date(), id);
      if (!yeni) return null;
      uygula(yeni);
      return cevap === 'tutamadi' ? id : null;
    },
    [uygula],
  );

  const orucTut = useCallback(() => {
    const id = yeniId();
    const yeni = islem.orucTut(son.current!, new Date(), id);
    if (!yeni) return null;
    uygula(yeni);
    return id;
  }, [uygula]);

  const orucDuzelt = useCallback(
    (yeniKalan: number) => {
      const yeni = islem.orucDuzelt(son.current!, yeniKalan, new Date(), yeniId());
      if (!yeni) return false;
      uygula(yeni);
      return true;
    },
    [uygula],
  );

  const geriAl = useCallback(
    (beklenenId?: string) => {
      const yeni = islem.geriAl(son.current!, new Date(), yeniId(), beklenenId);
      if (!yeni) return false;
      uygula(yeni);
      return true;
    },
    [uygula],
  );

  const bildirimCevabiIsle = useCallback(
    (bildirimVerisi: unknown, eylem: string) => {
      const v = son.current;
      if (!v) return null;
      const k = kazaBildirimiCevabi(v.kaza.kalan, v.islemler, bildirimVerisi, eylem);
      if (k) {
        const yeni = islem.kazaKil(v, k.vakit, new Date(), k.id);
        if (yeni) {
          uygula(yeni);
          return k.vakit;
        }
        return null;
      }
      const c = bildirimCevabi(v.gunluk, bildirimVerisi, eylem);
      if (c) vakitCevapla(c.gun, c.vakit, c.cevap);
      return null;
    },
    [vakitCevapla, uygula],
  );

  const ayarlariGuncelle = useCallback(
    (degistir: (a: Ayarlar) => Ayarlar) => uygula({ ...son.current!, ayarlar: degistir(son.current!.ayarlar) }),
    [uygula],
  );

  const yenidenHesapla = useCallback(
    (girdi: HesapGirdisi) => {
      const yeni = islem.yenidenHesapla(son.current!, girdi, new Date(), yeniId());
      if (yeni) uygula(yeni);
    },
    [uygula],
  );

  const kazaDuzelt = useCallback(
    (yeniKalan: Record<KazaVakit, number>) => {
      const yeni = islem.kazaDuzelt(son.current!, yeniKalan, new Date(), yeniId());
      if (!yeni) return false;
      uygula(yeni);
      return true;
    },
    [uygula],
  );

  const yedektenYukle = useCallback(async (v: Veri) => {
    await depolama.kazaYaz(v.kaza);
    await depolama.gunlukYaz(v.gunluk);
    await depolama.islemleriYaz(v.islemler);
    await depolama.ramazanYaz(v.ramazan);
    await depolama.ayarlariYaz(v.ayarlar);
    son.current = v;
    setVeri(v);
    bildirimleriPlanla(v.ayarlar, v.gunluk, v.islemler);
    widgetiYenile(widgetVerisiAl(v));
  }, []);

  const deger = useMemo(
    () =>
      veri
        ? {
            veri,
            kurulumTamamla,
            kazaKil,
            vakitCevapla,
            ozelHal,
            cevapKaldir,
            ramazanCevapla,
            orucTut,
            orucDuzelt,
            geriAl,
            bildirimCevabiIsle,
            bildirimleriYenile,
            ayarlariGuncelle,
            yenidenHesapla,
            kazaDuzelt,
            yedektenYukle,
          }
        : null,
    [
      veri,
      kurulumTamamla,
      kazaKil,
      vakitCevapla,
      ozelHal,
      cevapKaldir,
      ramazanCevapla,
      orucTut,
      orucDuzelt,
      geriAl,
      bildirimCevabiIsle,
      bildirimleriYenile,
      ayarlariGuncelle,
      yenidenHesapla,
      kazaDuzelt,
      yedektenYukle,
    ],
  );

  return <VeriBaglami.Provider value={deger}>{children(deger !== null)}</VeriBaglami.Provider>;
}
