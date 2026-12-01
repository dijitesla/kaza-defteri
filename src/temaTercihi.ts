// Tema tercihi (açık / koyu / telefona göre). Stiller modül yüklenirken oluştuğu için tercih
// uygulama açılırken eşzamanlı okunur; bu yüzden AsyncStorage yerine küçük bir dosyada tutulur.
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export type TemaTercihi = 'sistem' | 'acik' | 'koyu';
export const TEMA_TERCIHLERI: readonly TemaTercihi[] = ['sistem', 'acik', 'koyu'];

const WEB_ANAHTARI = 'kd:tema';

function gecerli(d: unknown): TemaTercihi {
  return TEMA_TERCIHLERI.includes(d as TemaTercihi) ? (d as TemaTercihi) : 'sistem';
}

function dosya(): File {
  return new File(Paths.document, 'tema.txt');
}

export function temaTercihiOku(): TemaTercihi {
  try {
    if (Platform.OS === 'web') return gecerli(globalThis.localStorage?.getItem(WEB_ANAHTARI));
    const f = dosya();
    return f.exists ? gecerli(f.textSync().trim()) : 'sistem';
  } catch {
    return 'sistem';
  }
}

export function temaTercihiYaz(t: TemaTercihi): boolean {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(WEB_ANAHTARI, t);
      return true;
    }
    const f = dosya();
    if (!f.exists) f.create();
    f.write(t);
    return true;
  } catch {
    return false;
  }
}
