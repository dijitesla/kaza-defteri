import { bosHatim, sayfaOku } from '../hatim';
import { mukabelePlani, ramazanGunlugu, ramazanOzeti } from '../ramazanGunlugu';

const r = { gun: 3, toplam: 29, bas: '2027-02-08' };

describe('ramazanGunlugu', () => {
  it('her gün için oruç, teravih, sayfa; gelecek günler işaretli', () => {
    let h = bosHatim();
    h = sayfaOku(h, 20, '2027-02-08').durum;
    h = sayfaOku(h, 15, '2027-02-09').durum;
    h = sayfaOku(h, 5, '2027-02-01').durum; // Ramazan öncesi
    const g = ramazanGunlugu(r, '2027-02-10', { '2027-02-08': 'tuttu', '2027-02-09': 'tutamadi' }, ['2027-02-08'], h);
    expect(g).toHaveLength(29);
    expect(g[0]).toEqual({ tarih: '2027-02-08', no: 1, oruc: 'tuttu', teravih: true, sayfa: 20, gelecek: false });
    expect(g[1]).toMatchObject({ oruc: 'tutamadi', teravih: false, sayfa: 15 });
    expect(g[3].gelecek).toBe(true);
    expect(g[28].tarih).toBe('2027-03-08');
    expect(ramazanOzeti(g)).toEqual({ oruc: 1, tutulamayan: 1, teravih: 1, sayfa: 35 });
  });
});

describe('mukabelePlani', () => {
  it('604 sayfa gün sayısına bölünür; geride/ileride farkı', () => {
    let h = bosHatim();
    h = sayfaOku(h, 30, '2027-02-08').durum;
    h = sayfaOku(h, 10, '2027-02-10').durum;
    h = sayfaOku(h, 50, '2027-02-01').durum; // sayılmaz
    const p = mukabelePlani(r, '2027-02-10', h);
    expect(p.gunlukHedef).toBe(21);
    expect(p.beklenen).toBe(63);
    expect(p.okunan).toBe(40);
    expect(p.bugunOkunan).toBe(10);
    expect(p.fark).toBe(-23);
    expect(p.yuzde).toBe(7);
  });
  it('son günde beklenen 604 ile sınırlı', () => {
    expect(mukabelePlani({ ...r, gun: 29 }, '2027-03-08', bosHatim()).beklenen).toBe(604);
  });
});
