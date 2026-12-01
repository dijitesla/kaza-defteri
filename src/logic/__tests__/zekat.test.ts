import { fitreHesapla, NISAP_ALTIN_GRAM, paraMetni, tutarOku, zekatHesapla, type ZekatGirdisi } from '../zekat';

describe('tutarOku', () => {
  it.each([
    ['3000', 3000],
    ['3.000', 3000],
    ['1.250.000', 1250000],
    ['1.250,50', 1250.5],
    ['80,18', 80.18],
    ['80.18', 80.18],
    [' 2 500 ₺', 2500],
    ['', 0],
    ['abc', 0],
    ['-5', 0],
  ])('%s → %s', (s, n) => expect(tutarOku(s)).toBe(n));
});

describe('paraMetni', () => {
  it.each([
    [0, '0'],
    [1250.5, '1.250,50'],
    [6250, '6.250'],
    [240540.004, '240.540'],
    [1234567.891, '1.234.567,89'],
  ])('%s → %s', (n, s) => expect(paraMetni(n)).toBe(s));
});

describe('fitreHesapla', () => {
  it('kişi sayısı × kişi başı tutar', () => {
    expect(fitreHesapla(4, 240)).toEqual({ kisi: 4, kisiBasi: 240, toplam: 960 });
    expect(fitreHesapla(-1, 240).toplam).toBe(0);
    expect(fitreHesapla(2.7, 100).toplam).toBe(200);
  });
});

describe('zekatHesapla', () => {
  const bos: ZekatGirdisi = { nakit: 0, altinGram: 0, altinGramFiyat: 3000, doviz: 0, ticariMal: 0, alacak: 0, borc: 0 };

  it('nisap 80,18 gram altın; üstündeyse net varlığın kırkta biri', () => {
    const s = zekatHesapla({ ...bos, nakit: 200000, altinGram: 20, doviz: 10000, borc: 20000 });
    expect(s.altinDegeri).toBe(60000);
    expect(s.varlik).toBe(270000);
    expect(s.net).toBe(250000);
    expect(s.nisapGram).toBe(NISAP_ALTIN_GRAM);
    expect(s.nisapTutari).toBeCloseTo(240540);
    expect(s.yukumlu).toBe(true);
    expect(s.zekat).toBe(6250);
  });

  it('nisabın altında zekât yok', () => {
    const s = zekatHesapla({ ...bos, nakit: 240000 });
    expect(s.yukumlu).toBe(false);
    expect(s.zekat).toBe(0);
  });

  it('borç varlığı aşarsa yükümlülük yok', () => {
    expect(zekatHesapla({ ...bos, nakit: 100, borc: 500 }).yukumlu).toBe(false);
  });

  it('altın fiyatı yoksa nisap hesaplanamaz', () => {
    const s = zekatHesapla({ ...bos, altinGramFiyat: 0, nakit: 1e7 });
    expect(s.eksik).toBe(true);
    expect(s.zekat).toBe(0);
  });

  it('nisap gramı değiştirilebilir', () => {
    expect(zekatHesapla({ ...bos, nakit: 100000, nisapGram: 20 }).yukumlu).toBe(true);
  });
});
