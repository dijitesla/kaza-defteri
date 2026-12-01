import type { GunlukDurum, Islem } from '../../types';
import { ayinSonGunu, ayOzeti, aylikOzetler, ozetBos } from '../aylikOzet';

const tam = { sabah: 'kilindi', ogle: 'kilindi', ikindi: 'kilindi', aksam: 'kilindi', yatsi: 'kilindi' } as const;
const muaf = { sabah: 'muaf', ogle: 'muaf', ikindi: 'muaf', aksam: 'muaf', yatsi: 'muaf' } as const;

let sira = 0;
const kil = (zaman: string, vakit: Islem['vakit'] = 'sabah'): Islem => ({
  id: `k${++sira}`,
  zaman: new Date(zaman).toISOString(),
  tur: 'kaza_kilindi',
  vakit,
  degisim: { [vakit!]: -1 },
});
const geriAl = (i: Islem): Islem => ({
  id: `g${++sira}`,
  zaman: i.zaman,
  tur: 'geri_alindi',
  geriAlinanId: i.id,
  degisim: { sabah: 1 },
});

describe('ayOzeti', () => {
  it('ay içindeki kazaları vakit vakit sayar, geri alınanı ve başka ayı saymaz', () => {
    const a = kil('2026-11-03T10:00:00', 'sabah');
    const b = kil('2026-11-03T11:00:00', 'ogle');
    const c = kil('2026-11-20T11:00:00', 'vitir');
    const d = kil('2026-11-21T11:00:00', 'sabah');
    const disari = kil('2026-12-01T00:30:00', 'sabah');
    const once = kil('2026-10-31T23:30:00', 'sabah');
    const o = ayOzeti([once, a, b, c, d, geriAl(d), disari], {}, 2026, 10);
    expect(o.kaza).toBe(3);
    expect(o.kazaVakit).toEqual({ sabah: 1, ogle: 1, ikindi: 0, aksam: 0, yatsi: 0, vitir: 1 });
    expect(o.enCokKazaGunu).toEqual({ gun: '2026-11-03', kaza: 2 });
  });

  it('günlük cevapları, tam günleri ve ay içindeki en uzun seriyi sayar', () => {
    const g: GunlukDurum = {
      '2026-10-31': tam, // önceki ay: sayılmaz
      '2026-11-01': tam,
      '2026-11-02': tam,
      '2026-11-03': { ...tam, ikindi: 'kilinamadi' },
      '2026-11-04': tam,
      '2026-11-05': muaf, // seriyi bozmaz, sayılmaz
      '2026-11-06': tam,
      '2026-11-07': tam,
    };
    const o = ayOzeti([], g, 2026, 10);
    expect(o.kilindi).toBe(5 * 5 + 4);
    expect(o.kilinamadi).toBe(1);
    expect(o.tamGun).toBe(5);
    expect(o.enUzunSeri).toBe(3);
    expect(o.enCokKazaGunu).toBeNull();
  });

  it('boş ay', () => {
    expect(ozetBos(ayOzeti([], {}, 2026, 1))).toBe(true);
    expect(ozetBos(ayOzeti([kil('2026-02-10T10:00:00')], {}, 2026, 1))).toBe(false);
  });
});

describe('aylikOzetler', () => {
  it('bu ay her zaman var, kayıtsız önceki aylar atlanır, yeniden eskiye', () => {
    const l = aylikOzetler([kil('2026-09-10T10:00:00')], { '2026-11-02': tam }, new Date('2026-12-05T12:00:00'), 6);
    expect(l.map((o) => `${o.yil}-${o.ay}`)).toEqual(['2026-11', '2026-10', '2026-8']);
  });
  it('yıl geçişi', () => {
    const l = aylikOzetler([kil('2025-12-31T10:00:00')], {}, new Date('2026-01-02T12:00:00'), 3);
    expect(l.map((o) => `${o.yil}-${o.ay}`)).toEqual(['2026-0', '2025-11']);
  });
});

describe('ayinSonGunu', () => {
  it.each([
    ['2026-11-30', true],
    ['2026-11-29', false],
    ['2026-12-31', true],
    ['2028-02-29', true],
    ['2026-02-28', true],
    ['2028-02-28', false],
  ])('%s → %s', (g, beklenen) => expect(ayinSonGunu(g)).toBe(beklenen));
});
