import { kaliciListe } from '../kaliciBildirim';
import { saatMetni } from '../tarih';
import { gununVakitleri } from '../vakitler';

const ayarlar = {
  konum: { ad: 'Fatsa, Ordu', enlem: 41.0299, boylam: 37.5013 },
  dakikaDuzeltme: { sabah: 0, ogle: 0, ikindi: 0, aksam: 0, yatsi: 0 },
};

it('geçmiş vakitler yok, sıralı, ilk satır sıradaki vakit', () => {
  const v = gununVakitleri(ayarlar.konum, '2026-12-21', ayarlar.dakikaDuzeltme);
  const simdi = new Date(v.ogle.getTime() + 60_000);
  const l = kaliciListe(ayarlar, simdi, 2);
  expect(l).toHaveLength(3 + 6); // bugün ikindi, akşam, yatsı + yarın altı vakit
  expect(l[0].zaman).toBe(v.ikindi.getTime());
  expect(l[0].baslik).toBe(`Sıradaki: İkindi ${saatMetni(v.ikindi)}`);
  expect(l[0].govde).toBe('Fatsa, Ordu');
  for (let i = 1; i < l.length; i++) expect(l[i].zaman).toBeGreaterThan(l[i - 1].zaman);
});
