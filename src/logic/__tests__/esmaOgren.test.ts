import { ESMA } from '../../data/esma';
import {
  bosEsmaDurumu,
  calismaSerisi,
  cevapla,
  esmaDurumunuTamamla,
  OGRENILDI,
  ogrenilenSayisi,
  soruOlustur,
} from '../esmaOgren';

describe('soruOlustur', () => {
  it('dört farklı seçenek, doğru cevap doğru yerde', () => {
    for (let tohum = 1; tohum < 200; tohum++) {
      const s = soruOlustur(bosEsmaDurumu(), tohum);
      expect(s.secenekler).toHaveLength(4);
      expect(new Set(s.secenekler).size).toBe(4);
      expect(s.secenekler[s.dogru]).toBe(s.tur === 'anlam' ? s.esma.anlam : s.esma.ad);
    }
  });
  it('aynı tohum aynı soru', () => {
    expect(soruOlustur(bosEsmaDurumu(), 42)).toEqual(soruOlustur(bosEsmaDurumu(), 42));
  });
  it('yeni başlayana ilk esmalardan sorar; seviyesi yüksek olanı sormaz', () => {
    expect(soruOlustur(bosEsmaDurumu(), 7).esma.sira).toBeLessThanOrEqual(5);
    const d = bosEsmaDurumu();
    for (const e of ESMA.slice(0, 98)) d.seviye[e.sira] = 2;
    expect(soruOlustur(d, 3).esma.sira).toBe(99);
  });
});

describe('cevapla ve sayımlar', () => {
  it('doğru seviyeyi artırır, yanlış sıfırlar; üst sınır var', () => {
    let d = bosEsmaDurumu();
    for (let i = 0; i < 5; i++) d = cevapla(d, 2, true, '2026-12-21');
    expect(d.seviye[2]).toBe(OGRENILDI);
    expect(ogrenilenSayisi(d)).toBe(1);
    d = cevapla(d, 2, false, '2026-12-21');
    expect(d.seviye[2]).toBe(0);
    expect(d.gunler['2026-12-21']).toBe(6);
  });
  it('çalışma serisi', () => {
    const d = { seviye: {}, gunler: { '2026-12-19': 3, '2026-12-20': 1 } };
    expect(calismaSerisi(d, '2026-12-21')).toBe(2);
    expect(calismaSerisi({ ...d, gunler: { ...d.gunler, '2026-12-21': 1 } }, '2026-12-21')).toBe(3);
    expect(calismaSerisi(d, '2026-12-23')).toBe(0);
  });
  it('kayıt doğrulama', () => {
    expect(esmaDurumunuTamamla({ seviye: { 1: 2, 200: 1, 3: 9, x: 1 }, gunler: { '2026-12-21': 2, kotu: 1 } })).toEqual({
      seviye: { 1: 2, 3: OGRENILDI },
      gunler: { '2026-12-21': 2 },
    });
    expect(esmaDurumunuTamamla(null)).toEqual(bosEsmaDurumu());
  });
});
