// Dil tercihi (telefona göre / Türkçe / Deutsch / English). Metinler modül yüklenirken seçildiği için
// tercih açılışta eşzamanlı okunur ve küçük bir dosyada tutulur (tema tercihi gibi).
import { Platform } from 'react-native';

export type Dil = 'tr' | 'de' | 'en';
export type DilTercihi = 'sistem' | Dil;
export const DIL_TERCIHLERI: readonly DilTercihi[] = ['sistem', 'tr', 'de', 'en'];
/** Dillerin kendi adları; çevrilmez. */
export const DIL_ADLARI: Record<Dil, string> = { tr: 'Türkçe', de: 'Deutsch', en: 'English' };

const WEB_ANAHTARI = 'kd:dil';

function gecerli(d: unknown): DilTercihi {
  return DIL_TERCIHLERI.includes(d as DilTercihi) ? (d as DilTercihi) : 'sistem';
}

function dosya() {
  // Testte ve web'de dosya sistemi yok; yalnızca gerektiğinde yüklenir.
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  return new File(Paths.document, 'dil.txt');
}

export function dilTercihiOku(): DilTercihi {
  try {
    if (Platform.OS === 'web') return gecerli(globalThis.localStorage?.getItem(WEB_ANAHTARI));
    const f = dosya();
    return f.exists ? gecerli(f.textSync().trim()) : 'sistem';
  } catch {
    return 'sistem';
  }
}

export function dilTercihiYaz(d: DilTercihi): boolean {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(WEB_ANAHTARI, d);
      return true;
    }
    const f = dosya();
    if (!f.exists) f.create();
    f.write(d);
    return true;
  } catch {
    return false;
  }
}

/** Telefonun dili: Almanca ya da İngilizce ise o; diğer her durumda Türkçe. */
export function sistemDili(yerel?: string): Dil {
  let y = yerel;
  if (!y) {
    try {
      y = Intl.DateTimeFormat().resolvedOptions().locale;
    } catch {
      y = 'tr';
    }
  }
  const kod = (y ?? 'tr').toLowerCase().slice(0, 2);
  return kod === 'de' ? 'de' : kod === 'en' ? 'en' : 'tr';
}

/** Açılışta kullanılacak dil. Testlerde her zaman Türkçe. */
export function aktifDil(): Dil {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') return 'tr';
  const tercih = dilTercihiOku();
  return tercih === 'sistem' ? sistemDili() : tercih;
}
