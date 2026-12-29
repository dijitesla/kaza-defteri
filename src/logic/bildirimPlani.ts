// Bildirim planı ve bildirim cevapları. Kaynak: docs/SPEC.md, Bölüm 6.
import { ayinSonGunu } from './aylikOzet';
import { gununIcerigi, kisalt } from './gunun';
import { t, VAKIT_ADLARI } from '../metinler';
import type { Ayarlar, GunlukDurum, Islem, KazaVakit, Vakit } from '../types';
import { enCokBorcluVakit } from './islemler';
import { VAKITLER } from '../types';
import { bugunkuGunler, ramazanGunu } from './diniGun';
import { vakitHadisi } from './hadis';
import { gunEkle, gunOglesi, cumleIci, saatMetni } from './tarih';
import type { VakitAraligi } from './vakitler';

/** Bugünden itibaren kaç gün planlanır (iOS'ta bekleyen bildirim sınırı 64). */
export const PLAN_GUN_SAYISI = 6;

export type BildirimTuru = 'giris' | 'soru' | 'yaklasma' | 'sahur' | 'dinigun' | 'cuma' | 'kaza' | 'aySonu' | 'gunun' | 'haftaSonu';
/**
 * GIRIS ve SORU düğmelidir; KAZA kaza hatırlatmasıdır ("Kıldım" bir kaza düşer);
 * BILGI yalnızca bilgi verir (vakit yaklaşıyor, sahur, dini gün).
 */
export type Kategori = 'GIRIS' | 'SORU' | 'KAZA' | 'BILGI';

/** Bildirim düğmelerinin kimlikleri. */
export const EYLEM = { kildim: 'KILDIM', kilamadim: 'KILAMADIM', sonra: 'SONRA' } as const;

export interface BildirimVerisi {
  gun: string;
  vakit: Vakit;
  tur: BildirimTuru;
}

export interface PlanliBildirim {
  id: string; // '{YYYY-MM-DD}_{vakit}_giris' | '{YYYY-MM-DD}_{vakit}_soru'
  zaman: Date;
  kategori: Kategori;
  baslik: string;
  govde: string;
  veri: BildirimVerisi;
}

export const bildirimId = (gun: string, vakit: Vakit, tur: BildirimTuru) => `${gun}_${vakit}_${tur}`;

/** Dini gün bildirimi saati (yerel). */
const DINI_GUN_SAATI = 10;
/** Cuma hatırlatması öğle vaktinden bu kadar dakika önce. */
export const CUMA_ONCE_DK = 60;
/** Kaza hedefi hatırlatması saati (yerel). */
export const KAZA_HATIRLATMA_SAATI = 21;
/** Aylık özet hatırlatması ayın son günü bu saatte. */
export const AY_SONU_SAATI = 20;
/** Haftalık özet hatırlatması Pazar günü bu saatte. */
export const HAFTA_SONU_SAATI = 19;
/** Günün kartı bildirimi her sabah bu saatte. */
export const GUNUN_SAATI = 9;
const GUNUN_ETIKETI = { ayet: 'gunun.ayet', hadis: 'gunun.hadis', dua: 'gunun.dua', esma: 'gunun.esma' } as const;

const DK = 60_000;

/**
 * "Kıldın mı?" zamanı: vakit çıkışından soruDakika önce.
 * Sabah: bu süre vaktin yarısından uzunsa vaktin ortası (SPEC 6.1.4). Aynı koruma diğer vakitlerde de
 * uygulanır, soru vakit girmeden gelmesin.
 * Yatsı: sabit saat (yatsiSoruSaati). Saat yatsı girişinden önceyse gece yarısından sonrası sayılır;
 * yine de vakit çıkmış oluyorsa diğer vakitlerin kuralı uygulanır.
 */
export function soruZamani(
  vakit: Vakit,
  gun: string,
  aralik: VakitAraligi,
  bildirim: Ayarlar['bildirim'],
): Date {
  const giris = aralik.giris.getTime();
  const cikis = aralik.cikis.getTime();
  const orta = new Date(giris + (cikis - giris) / 2);
  const oncesi = () => (bildirim.soruDakika * DK > (cikis - giris) / 2 ? orta : new Date(cikis - bildirim.soruDakika * DK));

  if (vakit !== 'yatsi') return oncesi();

  const [sa, dk] = bildirim.yatsiSoruSaati.split(':').map(Number);
  const z = gunOglesi(gun);
  z.setHours(sa, dk, 0, 0);
  if (z.getTime() <= giris) z.setDate(z.getDate() + 1);
  return z.getTime() < cikis ? z : oncesi();
}

/** Vakit girdi bildirimi: vakit bilgisi, altında o vaktin hadisi (Vakitler ekranındakiyle aynı). */
function girisGovdesi(ust: string, vakit: Vakit, giris: Date): string {
  if (!Number.isFinite(giris.getTime())) return ust;
  const h = vakitHadisi(vakit, giris);
  return `${ust}\n\n${h.metin} (${h.kaynak})`;
}

interface PlanGirdisi {
  ayarlar: Pick<Ayarlar, 'konum' | 'bildirim'> & Partial<Pick<Ayarlar, 'gunlukHedef'>>;
  gunluk: GunlukDurum;
  /** Bugün kılınan kaza sayısı; hedef tamamsa bugünün kaza hatırlatması planlanmaz. */
  bugunKilinanKaza?: number;
  bugun: string;
  simdi: Date;
  araliklar: (gun: string) => Record<Vakit, VakitAraligi>;
  /** Planlanacak en fazla bildirim (iOS'ta bekleyen bildirim sınırı 64); en yakın olanlar tutulur. */
  sinir?: number;
}

/** Planlanacak bildirimler, zamana göre sıralı. Cevaplanmış vakitler ve geçmiş zamanlar atlanır. */
export function bildirimPlani(g: PlanGirdisi): PlanliBildirim[] {
  const { bildirim, konum } = g.ayarlar;
  const liste: PlanliBildirim[] = [];
  // Dünün yatsı sorusu gece yarısından sonraya düşebilir; bu yüzden dünden başlanır.
  for (let fark = -1; fark < PLAN_GUN_SAYISI; fark++) {
    const gun = gunEkle(g.bugun, fark);
    const a = g.araliklar(gun);
    for (const vakit of VAKITLER) {
      if (!bildirim.vakitler[vakit]) continue;
      if (g.gunluk[gun]?.[vakit] && g.gunluk[gun][vakit] !== 'cevapsiz') continue;
      const Vakit = VAKIT_ADLARI[vakit];
      const aralik = a[vakit];

      if (bildirim.yaklasmaDakika > 0) {
        liste.push({
          id: bildirimId(gun, vakit, 'yaklasma'),
          zaman: new Date(aralik.giris.getTime() - bildirim.yaklasmaDakika * DK),
          kategori: 'BILGI',
          baslik: t('bildirim.yaklasmaBaslik', { Vakit, dk: bildirim.yaklasmaDakika }),
          govde: t('bildirim.yaklasmaGovde', { Konum: konum.ad, vakit: cumleIci(Vakit), saat: saatMetni(aralik.giris) }),
          veri: { gun, vakit, tur: 'yaklasma' },
        });
      }

      if (bildirim.girisBildirimi) {
        liste.push({
          id: bildirimId(gun, vakit, 'giris'),
          zaman: aralik.giris,
          kategori: 'GIRIS',
          baslik: t('bildirim.girisBaslik', { Vakit }),
          govde: girisGovdesi(t('bildirim.girisGovde', { Konum: konum.ad, vakit: cumleIci(Vakit), saat: saatMetni(aralik.giris) }), vakit, aralik.giris),
          veri: { gun, vakit, tur: 'giris' },
        });
      }
      liste.push({
        id: bildirimId(gun, vakit, 'soru'),
        zaman: soruZamani(vakit, gun, aralik, bildirim),
        kategori: 'SORU',
        baslik: t('bildirim.soruBaslik', { Vakit }),
        govde:
          vakit === 'yatsi'
            ? t('bildirim.yatsiSoruGovde')
            : t('bildirim.soruGovde', { Vakit, saat: saatMetni(aralik.cikis) }),
        veri: { gun, vakit, tur: 'soru' },
      });
    }
  }

  // Ramazan'da sahur hatırlatması ve dini gün bildirimleri (vakit seçimlerinden bağımsız).
  for (let fark = 0; fark < PLAN_GUN_SAYISI; fark++) {
    const gun = gunEkle(g.bugun, fark);
    if (bildirim.sahurDakika > 0 && ramazanGunu(gun)) {
      const imsak = g.araliklar(gun).sabah.giris;
      liste.push({
        id: bildirimId(gun, 'sabah', 'sahur'),
        zaman: new Date(imsak.getTime() - bildirim.sahurDakika * DK),
        kategori: 'BILGI',
        baslik: t('bildirim.sahurBaslik'),
        govde: t('bildirim.sahurGovde', { dk: bildirim.sahurDakika, saat: saatMetni(imsak) }),
        veri: { gun, vakit: 'sabah', tur: 'sahur' },
      });
    }
    if (bildirim.diniGunBildirimi) {
      bugunkuGunler(gun).forEach((dg, i) => {
        const zaman = gunOglesi(gun);
        zaman.setHours(DINI_GUN_SAATI, 0, 0, 0);
        const govde =
          dg.tur === 'kandil'
            ? t('bildirim.kandilGovde', { ad: dg.ad })
            : dg.tur === 'bayram'
              ? t('bildirim.bayramGovde')
              : t('bildirim.gunGovde', { ad: dg.ad });
        liste.push({
          id: `${gun}_dinigun_${i}`,
          zaman,
          kategori: 'BILGI',
          baslik: t('bildirim.diniGunBaslik', { ad: dg.ad }),
          govde,
          veri: { gun, vakit: 'sabah', tur: 'dinigun' },
        });
      });
    }
  }

  // Cuma hatırlatması ve günlük kaza hedefi hatırlatması.
  const hedef = g.ayarlar.gunlukHedef ?? 0;
  for (let fark = 0; fark < PLAN_GUN_SAYISI; fark++) {
    const gun = gunEkle(g.bugun, fark);
    if (bildirim.cumaBildirimi && gunOglesi(gun).getDay() === 5) {
      const ogle = g.araliklar(gun).ogle.giris;
      liste.push({
        id: bildirimId(gun, 'ogle', 'cuma'),
        zaman: new Date(ogle.getTime() - CUMA_ONCE_DK * DK),
        kategori: 'BILGI',
        baslik: t('bildirim.cumaBaslik'),
        govde: t('bildirim.cumaGovde', { saat: saatMetni(ogle) }),
        veri: { gun, vakit: 'ogle', tur: 'cuma' },
      });
    }
    if (bildirim.kazaHatirlatma && hedef > 0 && !(fark === 0 && (g.bugunKilinanKaza ?? 0) >= hedef)) {
      const zaman = gunOglesi(gun);
      zaman.setHours(KAZA_HATIRLATMA_SAATI, 0, 0, 0);
      liste.push({
        id: bildirimId(gun, 'yatsi', 'kaza'),
        zaman,
        kategori: 'KAZA',
        baslik: t('bildirim.kazaBaslik'),
        govde: t('bildirim.kazaGovde', { n: hedef }),
        veri: { gun, vakit: 'yatsi', tur: 'kaza' },
      });
    }
    if (bildirim.gununBildirimi) {
      const zaman = gunOglesi(gun);
      zaman.setHours(GUNUN_SAATI, 0, 0, 0);
      const c = gununIcerigi(zaman);
      liste.push({
        id: bildirimId(gun, 'sabah', 'gunun'),
        zaman,
        kategori: 'BILGI',
        baslik: c.baslik ? `${t(GUNUN_ETIKETI[c.tur])}: ${c.baslik}` : t(GUNUN_ETIKETI[c.tur]),
        govde: kisalt(c.metin, 140),
        veri: { gun, vakit: 'sabah', tur: 'gunun' },
      });
    }
    if (bildirim.haftalikOzet && gunOglesi(gun).getDay() === 0) {
      const zaman = gunOglesi(gun);
      zaman.setHours(HAFTA_SONU_SAATI, 0, 0, 0);
      liste.push({
        id: bildirimId(gun, 'aksam', 'haftaSonu'),
        zaman,
        kategori: 'BILGI',
        baslik: t('bildirim.haftaSonuBaslik'),
        govde: t('bildirim.haftaSonuGovde'),
        veri: { gun, vakit: 'aksam', tur: 'haftaSonu' },
      });
    }
    if (bildirim.aylikOzet && ayinSonGunu(gun)) {
      const zaman = gunOglesi(gun);
      zaman.setHours(AY_SONU_SAATI, 0, 0, 0);
      liste.push({
        id: bildirimId(gun, 'yatsi', 'aySonu'),
        zaman,
        kategori: 'BILGI',
        baslik: t('bildirim.aySonuBaslik'),
        govde: t('bildirim.aySonuGovde'),
        veri: { gun, vakit: 'yatsi', tur: 'aySonu' },
      });
    }
  }

  // Geçersiz zamanlar (ör. kutup bölgelerinde hesaplanamayan vakit) planlanmaz.
  const gelecek = liste
    .filter((b) => Number.isFinite(b.zaman.getTime()) && b.zaman.getTime() > g.simdi.getTime())
    .sort((x, y) => x.zaman.getTime() - y.zaman.getTime())
    .slice(0, g.sinir ?? Infinity);

  // Planın son soru bildirimi: kullanıcı uygulamayı açmazsa hatırlatmalar burada biter (SPEC 6.3).
  for (let i = gelecek.length - 1; i >= 0; i--) {
    if (gelecek[i].kategori === 'SORU') {
      gelecek[i] = { ...gelecek[i], govde: `${gelecek[i].govde} ${t('bildirim.sonUyari')}` };
      break;
    }
  }
  return gelecek;
}

/** Bildirim verisini doğrular (bildirim içeriği dışarıdan gelir). */
export function bildirimVerisiOku(x: unknown): BildirimVerisi | null {
  if (typeof x !== 'object' || x === null) return null;
  const v = x as Record<string, unknown>;
  if (typeof v.gun !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.gun)) return null;
  if (!VAKITLER.includes(v.vakit as Vakit)) return null;
  if (!['giris', 'soru', 'yaklasma', 'sahur', 'dinigun', 'cuma', 'kaza', 'aySonu', 'gunun', 'haftaSonu'].includes(v.tur as string)) return null;
  return { gun: v.gun, vakit: v.vakit as Vakit, tur: v.tur as BildirimTuru };
}

/**
 * Bildirim düğmesine basıldı: kaydedilecek cevap. "Sonra", bildirime dokunma ve
 * zaten cevaplanmış vakit için null (aynı vakit iki kez kazaya eklenmez).
 */
export function bildirimCevabi(
  gunluk: GunlukDurum,
  veri: unknown,
  eylem: string,
): { gun: string; vakit: Vakit; cevap: 'kilindi' | 'kilinamadi' } | null {
  const v = bildirimVerisiOku(veri);
  if (!v || (v.tur !== 'giris' && v.tur !== 'soru')) return null;
  let cevap: 'kilindi' | 'kilinamadi';
  if (eylem === EYLEM.kildim) cevap = 'kilindi';
  else if (eylem === EYLEM.kilamadim && v.tur === 'soru') cevap = 'kilinamadi';
  else return null;
  const mevcut = gunluk[v.gun]?.[v.vakit];
  if (mevcut && mevcut !== 'cevapsiz') return null;
  return { gun: v.gun, vakit: v.vakit, cevap };
}

/**
 * Kaza hatırlatmasındaki "Kıldım": en çok borcu olan vaktin bir kazası düşülür.
 * İşlem kimliği bildirimin gününden gelir; aynı bildirim iki kez işlenirse (uygulama açılışında
 * son cevap yeniden okunur) ikinci kez düşülmez. Borç yoksa ya da başka bir düğmeyse null.
 */
export function kazaBildirimiCevabi(
  kalan: Record<KazaVakit, number>,
  islemler: Islem[],
  veri: unknown,
  eylem: string,
): { vakit: KazaVakit; id: string } | null {
  const v = bildirimVerisiOku(veri);
  if (!v || v.tur !== 'kaza' || eylem !== EYLEM.kildim) return null;
  const id = `bildirim-kaza-${v.gun}`;
  if (islemler.some((i) => i.id === id)) return null;
  const vakit = enCokBorcluVakit(kalan);
  return vakit ? { vakit, id } : null;
}
