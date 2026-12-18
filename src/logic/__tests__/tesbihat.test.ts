import { enUzunTesbihatSerisi, bugunkuTesbihat, tesbihatEkle, tesbihatGunlugunuTamamla, tesbihatSerisi } from '../tesbihat';

describe('tesbihat günlüğü', () => {
  it('ekleme ve bugünkü sayı', () => {
    let d = tesbihatEkle({}, '2026-12-18');
    d = tesbihatEkle(d, '2026-12-18');
    expect(bugunkuTesbihat(d, '2026-12-18')).toBe(2);
    expect(bugunkuTesbihat(d, '2026-12-17')).toBe(0);
  });

  it('seri: bugün yapılmadıysa dünden sayar, boşlukta biter', () => {
    const d = { '2026-12-14': 1, '2026-12-15': 3, '2026-12-16': 1, '2026-12-17': 2 };
    expect(tesbihatSerisi(d, '2026-12-18')).toBe(4);
    expect(tesbihatSerisi({ ...d, '2026-12-18': 1 }, '2026-12-18')).toBe(5);
    expect(tesbihatSerisi(d, '2026-12-19')).toBe(0);
    expect(tesbihatSerisi({}, '2026-12-18')).toBe(0);
  });

  it('ay ve yıl geçişi', () => {
    expect(tesbihatSerisi({ '2026-12-31': 1, '2027-01-01': 1 }, '2027-01-01')).toBe(2);
  });

  it('eski günler budanır', () => {
    let d = {};
    for (let i = 0; i < 405; i++) d = tesbihatEkle(d, new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10));
    expect(Object.keys(d)).toHaveLength(400);
    expect(d).not.toHaveProperty('2025-01-01');
  });

  it('kayıttan okurken geçersizler atılır', () => {
    expect(tesbihatGunlugunuTamamla({ '2026-12-18': 2, x: 1, '2026-12-17': -1, '2026-12-16': 1.5 })).toEqual({ '2026-12-18': 2 });
    expect(tesbihatGunlugunuTamamla(null)).toEqual({});
    expect(tesbihatGunlugunuTamamla([1])).toEqual({});
  });
});

describe('enUzunTesbihatSerisi', () => {
  it('kayıtlardaki en uzun art arda gün', () => {
    expect(enUzunTesbihatSerisi({})).toBe(0);
    expect(enUzunTesbihatSerisi({ '2026-12-01': 1, '2026-12-02': 1, '2026-12-04': 1, '2026-12-05': 1, '2026-12-06': 2 })).toBe(3);
    expect(enUzunTesbihatSerisi({ '2026-12-31': 1, '2027-01-01': 1 })).toBe(2);
  });
});
