import { DUALAR } from '../../data/dualar';
import { ESMA } from '../../data/esma';
import { AYET_KARTLARI, GUNUN_SIRASI, ayetIcerigi, ayetKaynagi, gununIcerigi, kisalt } from '../gunun';

const gun = (y: number, a: number, g: number, s = 12) => new Date(y, a - 1, g, s);

describe('gununIcerigi', () => {
  it('dört gün boyunca dört farklı tür, sonra döngü', () => {
    const turler = [0, 1, 2, 3, 4].map((i) => gununIcerigi(gun(2026, 12, 18 + i)).tur);
    expect(new Set(turler.slice(0, 4)).size).toBe(4);
    expect(turler[4]).toBe(turler[0]);
    expect(GUNUN_SIRASI).toHaveLength(4);
  });

  it('gün içinde saat değişse de aynı içerik', () => {
    expect(gununIcerigi(gun(2026, 12, 18, 0))).toEqual(gununIcerigi(gun(2026, 12, 18, 23)));
  });

  it('aynı türden iki ardışık kart farklı içerik gösterir', () => {
    const a = gununIcerigi(gun(2026, 12, 18));
    const b = gununIcerigi(gun(2026, 12, 22));
    expect(b.tur).toBe(a.tur);
    expect(b.metin).not.toBe(a.metin);
  });

  it('her içerikte metin ve kaynak dolu', () => {
    for (let i = 0; i < 400; i++) {
      const c = gununIcerigi(gun(2027, 1, 1 + i));
      expect(c.metin.length).toBeGreaterThan(5);
      expect(c.kaynak.length).toBeGreaterThan(3);
      if (c.tur === 'esma') expect(ESMA.some((e) => e.ad === c.baslik)).toBe(true);
      if (c.tur === 'dua') expect(DUALAR.some((d) => d.ad === c.baslik)).toBe(true);
    }
  });
});

describe('ayet kartı', () => {
  it('kaynak sure:ayet aralığı', () => {
    const kursi = AYET_KARTLARI.find((s) => s.id === 'ayetelkursi')!;
    expect(ayetKaynagi(kursi)).toBe("Kur'an-ı Kerim, 2:255");
    const amene = AYET_KARTLARI.find((s) => s.id === 'amenerrasulu')!;
    expect(ayetKaynagi(amene)).toBe("Kur'an-ı Kerim, 2:285-286");
  });
  it('mealler tek metinde, nokta ile biter', () => {
    const f = ayetIcerigi(AYET_KARTLARI.find((s) => s.id === 'fatiha')!);
    expect(f.metin.startsWith("Rahman ve Rahim olan Allah'ın adıyla. Hamd")).toBe(true);
    expect(f.metin.endsWith('.')).toBe(true);
    expect(f.metin).not.toMatch(/\.\./);
  });
});

describe('kisalt', () => {
  it('kısa metin aynen', () => expect(kisalt('Kısa metin', 50)).toBe('Kısa metin'));
  it('uzun metin kelime sınırında, … ile', () => {
    const k = kisalt('Beş vakit namaz da böyledir. Onlar sayesinde Allah, günahları siler.', 30);
    expect(k.length).toBeLessThanOrEqual(30);
    expect(k.endsWith('…')).toBe(true);
    expect(k).toBe('Beş vakit namaz da böyledir…');
  });
});
