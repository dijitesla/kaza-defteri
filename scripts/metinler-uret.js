// docs/METINLER.md (Türkçe), METINLER.en.md ve METINLER.de.md tablolarından src/metinler.ts dosyasını üretir.
// Çalıştır: npm run metinler
const fs = require('fs');
const path = require('path');

const kok = path.join(__dirname, '..');
const vakitAnahtarlari = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi', 'vitir'];

function oku(dosya) {
  const md = fs.readFileSync(path.join(kok, 'docs', dosya), 'utf8');
  const metinler = {};
  for (const satir of md.split('\n')) {
    const m = satir.match(/^\|\s*([a-zA-Z]+\.[a-zA-Z]+)\s*\|\s*(.+?)\s*\|\s*$/);
    if (m) metinler[m[1]] = m[2];
  }
  // "Vakit adları: Sabah, Öğle, ..." satırı; sıra src/types.ts içindeki KAZA_VAKITLERI ile aynı.
  const vakitSatiri = md.match(/Vakit adları:\s*(.+?)\.\s*$/m);
  if (!vakitSatiri) throw new Error(`${dosya} içinde "Vakit adları" satırı bulunamadı`);
  const vakitAdlari = vakitSatiri[1].split(',').map((s) => s.trim());
  if (vakitAdlari.length !== vakitAnahtarlari.length) throw new Error(`${dosya}: vakit adı sayısı 6 değil`);
  return { metinler, vakit: Object.fromEntries(vakitAnahtarlari.map((k, i) => [k, vakitAdlari[i]])) };
}

const tr = oku('METINLER.md');
const en = oku('METINLER.en.md');
const de = oku('METINLER.de.md');
for (const [ad, d] of [['en', en], ['de', de]]) {
  const fazla = Object.keys(d.metinler).filter((k) => !(k in tr.metinler));
  if (fazla.length) throw new Error(`METINLER.${ad}.md içinde Türkçede olmayan anahtarlar: ${fazla.join(', ')}`);
}

const nesne = (o, girinti = '  ') =>
  Object.entries(o)
    .map(([k, v]) => `${girinti}${JSON.stringify(k)}: ${JSON.stringify(v)},`)
    .join('\n');

const cikti = `// Bu dosya otomatik üretilir. Elle düzenleme; docs/METINLER*.md dosyalarını değiştirip \`npm run metinler\` çalıştır.
import { aktifDil, type Dil } from './dilTercihi';
import type { KazaVakit } from './types';

export const METINLER = {
${nesne(tr.metinler)}
} as const;

export type MetinAnahtari = keyof typeof METINLER;

export const CEVIRILER: Record<Exclude<Dil, 'tr'>, Partial<Record<MetinAnahtari, string>>> = {
  en: {
${nesne(en.metinler, '    ')}
  },
  de: {
${nesne(de.metinler, '    ')}
  },
};

const VAKITLER_DILE_GORE: Record<Dil, Record<KazaVakit, string>> = {
  tr: {
${nesne(tr.vakit, '    ')}
  },
  en: {
${nesne(en.vakit, '    ')}
  },
  de: {
${nesne(de.vakit, '    ')}
  },
};

/** Uygulamanın açılıştaki dili (Ayarlar > Dil). Değişiklik bir sonraki açılışta uygulanır. */
export const DIL: Dil = aktifDil();

export const VAKIT_ADLARI: Record<KazaVakit, string> = VAKITLER_DILE_GORE[DIL];

/** Metni getirir (çevirisi yoksa Türkçesi), {alan} değişkenlerini doldurur. */
export function t(anahtar: MetinAnahtari, degiskenler?: Record<string, string | number>): string {
  const metin: string = (DIL !== 'tr' && CEVIRILER[DIL][anahtar]) || METINLER[anahtar];
  if (!degiskenler) return metin;
  return metin.replace(/\\{(\\w+)\\}/g, (tum, ad: string) =>
    ad in degiskenler ? String(degiskenler[ad]) : tum,
  );
}
`;

fs.writeFileSync(path.join(kok, 'src/metinler.ts'), cikti);
console.log(
  `${Object.keys(tr.metinler).length} metin yazıldı (en: ${Object.keys(en.metinler).length}, de: ${Object.keys(de.metinler).length}): src/metinler.ts`,
);
