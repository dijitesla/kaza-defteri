import { t } from '../../metinler';

describe('t', () => {
  it('metni döner', () => {
    expect(t('sekme.bugun')).toBe('Bugün');
  });

  it('değişkenleri doldurur', () => {
    expect(t('kurulum.adim', { n: 2 })).toBe('Kurulum, 2 / 3');
    expect(t('kaza.kaydedildi', { Vakit: 'Sabah' })).toBe('Sabah kazası kaydedildi');
  });

  it('verilmeyen değişkene dokunmaz', () => {
    expect(t('kaza.toplam', {})).toBe('Toplam kalan: {n}');
  });
});

describe('çeviriler', () => {
  const { METINLER, CEVIRILER } = require('../../metinler') as typeof import('../../metinler');
  const degiskenler = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  it.each(['en', 'de'] as const)('%s: her anahtar var, değişkenler Türkçedekiyle aynı', (dil) => {
    for (const [k, tr] of Object.entries(METINLER)) {
      const c = CEVIRILER[dil][k as keyof typeof METINLER];
      expect([k, typeof c === 'string' && c.length > 0]).toEqual([k, true]);
      expect([k, degiskenler(c!)]).toEqual([k, degiskenler(tr)]);
    }
  });
});

describe('sistemDili', () => {
  const { sistemDili } = require('../../dilTercihi') as typeof import('../../dilTercihi');
  it.each([
    ['de-DE', 'de'],
    ['de-AT', 'de'],
    ['en-GB', 'en'],
    ['tr-TR', 'tr'],
    ['nl-NL', 'tr'],
  ])('%s → %s', (y, d) => expect(sistemDili(y)).toBe(d));
});
