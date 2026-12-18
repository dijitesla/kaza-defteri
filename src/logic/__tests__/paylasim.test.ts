import type { DiniGun } from '../../data/diniGunler';
import { gununTebrigi, satirlaraBol, tebrikAdi } from '../paylasim';

describe('satirlaraBol', () => {
  it('kelimeleri bölmeden satırlara ayırır', () => {
    expect(satirlaraBol('Beş vakit namaz da böyledir', 12)).toEqual(['Beş vakit', 'namaz da', 'böyledir']);
  });
  it('fazla boşlukları siler', () => {
    expect(satirlaraBol('  bir   iki\nüç ', 20)).toEqual(['bir iki üç']);
  });
  it('sığmayan tek kelimeyi böler', () => {
    expect(satirlaraBol('abcdefghij kl', 4)).toEqual(['abcd', 'efgh', 'ij', 'kl']);
  });
  it('satır sınırını aşınca son satır … ile biter ve sınırı aşmaz', () => {
    const s = satirlaraBol('bir iki üç dört beş altı yedi sekiz dokuz on', 9, 2);
    expect(s).toHaveLength(2);
    expect(s[1].endsWith('…')).toBe(true);
    expect(s[1].length).toBeLessThanOrEqual(9);
  });
  it('boş metin', () => expect(satirlaraBol('', 10)).toEqual([]));
});

describe('tebrik', () => {
  it.each([
    ['Regaip Kandili', 'Regaip Kandiliniz'],
    ['Kadir Gecesi', 'Kadir Geceniz'],
    ['Ramazan Bayramı 1. Gün', 'Ramazan Bayramınız'],
    ['Kurban Bayramı 4. Gün', 'Kurban Bayramınız'],
    ['Hicri Yılbaşı', null],
  ])('%s → %s', (ad, beklenen) => expect(tebrikAdi(ad)).toBe(beklenen));

  const gunler: DiniGun[] = [
    { tarih: '2027-01-04', ad: 'Miraç Kandili', tur: 'kandil' },
    { tarih: '2027-03-08', ad: 'Ramazan Bayramı Arefesi', tur: 'arefe' },
    { tarih: '2027-03-09', ad: 'Ramazan Bayramı 1. Gün', tur: 'bayram' },
    { tarih: '2027-06-06', ad: 'Hicri Yılbaşı', tur: 'gun' },
  ] as DiniGun[];

  it('kandil ve bayram günü tebrik, Cuma tebriğinden önce gelir', () => {
    expect(gununTebrigi(gunler, '2027-01-04', true)?.baslik).toBe('Miraç Kandiliniz mübarek olsun');
    expect(gununTebrigi(gunler, '2027-03-09', false)?.baslik).toBe('Ramazan Bayramınız mübarek olsun');
  });
  it('arefe ve diğer günlerde yalnızca Cuma', () => {
    expect(gununTebrigi(gunler, '2027-03-08', false)).toBeNull();
    expect(gununTebrigi(gunler, '2027-06-06', false)).toBeNull();
    expect(gununTebrigi(gunler, '2027-06-06', true)?.baslik).toBe('Hayırlı Cumalar');
  });
});
