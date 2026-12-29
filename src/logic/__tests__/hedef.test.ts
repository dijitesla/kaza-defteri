import { bitisTarihi, gercekHiz, hedefIlerlemesi } from '../hedef';
import type { Islem } from '../../types';

const bugun = new Date(2026, 9, 9, 15);

describe('bitisTarihi', () => {
  it('hedef yoksa ya da borç bittiyse null', () => {
    expect(bitisTarihi(100, 0, bugun)).toBeNull();
    expect(bitisTarihi(0, 3, bugun)).toBeNull();
  });
  it('bugün de sayılır', () => {
    expect(bitisTarihi(3, 3, bugun)).toEqual(new Date(2026, 9, 9));
    expect(bitisTarihi(4, 3, bugun)).toEqual(new Date(2026, 9, 10));
  });
  it('ay ve yıl geçişleri', () => {
    // 5112 / 3 = 1704 gün
    expect(bitisTarihi(5112, 3, bugun)).toEqual(new Date(2026, 9, 9 + 1703));
    expect(bitisTarihi(5112, 3, bugun)!.getFullYear()).toBe(2031);
  });
});

it('hedefIlerlemesi', () => {
  expect(hedefIlerlemesi(2, 3)).toEqual({ kilinan: 2, hedef: 3, tamam: false });
  expect(hedefIlerlemesi(3, 3).tamam).toBe(true);
  expect(hedefIlerlemesi(5, 0).tamam).toBe(false);
});

describe('gercekHiz', () => {
  // bugun: 2026-10-09
  const kaza = (gun: number, id: string, saat = 10): Islem => ({
    id,
    zaman: new Date(2026, 9, gun, saat).toISOString(),
    tur: 'kaza_kilindi',
    vakit: 'sabah',
    degisim: { sabah: -1 },
  });
  // Son 30 gün: 10 Eylül – 9 Ekim
  const otuzGun = Array.from({ length: 30 }, (_, i) => kaza(9 - i, `k${i}`));

  it('son 30 günün ortalaması: günde 1 kazayla 10 kaza bugün dahil 10 günde biter', () => {
    const h = gercekHiz(otuzGun, 10, bugun);
    expect(h).toEqual({ gunluk: 1, gunSayisi: 30, tarih: new Date(2026, 9, 18) });
  });

  it('30 günden eski ve geri alınan kazalar sayılmaz', () => {
    const eski = kaza(-30, 'eski');
    const geri: Islem = { id: 'g', zaman: bugun.toISOString(), tur: 'geri_alindi', geriAlinanId: 'k0', degisim: { sabah: 1 } };
    const h = gercekHiz([...otuzGun, eski, geri], 29, bugun)!;
    expect(h.gunluk).toBeCloseTo(29 / 30);
    expect(h.tarih).toEqual(new Date(2026, 9, 9 + 30 - 1));
  });

  it('yeni kurulumda kurulumdan beri geçen günlere, en az 7 güne bölünür', () => {
    const ikiGun = [kaza(8, 'a'), kaza(9, 'b'), kaza(9, 'c'), kaza(9, 'd')];
    expect(gercekHiz(ikiGun, 70, bugun, new Date(2026, 9, 8, 9).toISOString())!.gunSayisi).toBe(7);
    const onGun = [kaza(1, 'a')];
    expect(gercekHiz(onGun, 70, bugun, new Date(2026, 8, 30, 9).toISOString())!.gunSayisi).toBe(10);
    expect(gercekHiz(onGun, 70, bugun, new Date(2025, 0, 1).toISOString())!.gunSayisi).toBe(30);
  });

  it('kaza kılınmadıysa, borç bittiyse ya da tarih çok uzaksa null', () => {
    expect(gercekHiz([], 100, bugun)).toBeNull();
    expect(gercekHiz(otuzGun, 0, bugun)).toBeNull();
    expect(gercekHiz([kaza(9, 'x')], 2_000_000, bugun)).toBeNull();
  });
});
