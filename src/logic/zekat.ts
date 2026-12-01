// Fitre ve zekât hesabı. Uygulama hüküm vermez: tutarları kullanıcı girer, hesap ve formül ekranda
// gösterilir. Nisap varsayılanı Diyanet İşleri Başkanlığı'nın esas aldığı 80,18 gram altındır.

export const NISAP_ALTIN_GRAM = 80.18;
export const ZEKAT_ORANI = 1 / 40;

/** Türkçe yazılmış tutarı okur: "1.250,50" → 1250.5, "80,18" → 80.18, "3000" → 3000. Geçersizse 0. */
export function tutarOku(s: string): number {
  let x = s.replace(/\s|₺|TL/gi, '');
  if (!x) return 0;
  if (x.includes(',')) x = x.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, '');
  const n = Number(x);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/** 1250.5 → "1.250,50"; tam sayıda kuruş yazılmaz. */
export function paraMetni(n: number): string {
  const yuvarlak = Math.round(n * 100) / 100;
  const [tam, kurus] = Math.abs(yuvarlak).toFixed(2).split('.');
  const gruplu = tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${yuvarlak < 0 ? '-' : ''}${gruplu}${kurus === '00' ? '' : `,${kurus}`}`;
}

export interface FitreSonucu {
  kisi: number;
  kisiBasi: number;
  toplam: number;
}

export function fitreHesapla(kisi: number, kisiBasi: number): FitreSonucu {
  const k = Math.max(0, Math.floor(kisi));
  const b = Math.max(0, kisiBasi);
  return { kisi: k, kisiBasi: b, toplam: k * b };
}

export interface ZekatGirdisi {
  nakit: number; // TL: banka ve elde
  altinGram: number; // 24 ayar karşılığı gram
  altinGramFiyat: number; // TL
  doviz: number; // TL karşılığı
  ticariMal: number; // TL
  alacak: number; // tahsili umulan alacaklar, TL
  borc: number; // TL
  nisapGram?: number;
}

export interface ZekatSonucu {
  altinDegeri: number;
  varlik: number; // borç düşülmeden
  net: number; // borç düşülmüş
  nisapGram: number;
  nisapTutari: number;
  yukumlu: boolean;
  zekat: number;
  eksik: boolean; // altın fiyatı girilmediği için nisap hesaplanamadı
}

export function zekatHesapla(g: ZekatGirdisi): ZekatSonucu {
  const nisapGram = g.nisapGram && g.nisapGram > 0 ? g.nisapGram : NISAP_ALTIN_GRAM;
  const altinDegeri = g.altinGram * g.altinGramFiyat;
  const varlik = g.nakit + altinDegeri + g.doviz + g.ticariMal + g.alacak;
  const net = varlik - g.borc;
  const nisapTutari = nisapGram * g.altinGramFiyat;
  const eksik = !(g.altinGramFiyat > 0);
  const yukumlu = !eksik && net > 0 && net >= nisapTutari;
  return { altinDegeri, varlik, net, nisapGram, nisapTutari, yukumlu, zekat: yukumlu ? net * ZEKAT_ORANI : 0, eksik };
}
