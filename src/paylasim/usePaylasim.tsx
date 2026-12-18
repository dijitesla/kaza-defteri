// Paylaşım kartını görsele çevirip telefonun paylaş menüsünü açar.
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Platform, Share, View } from 'react-native';
import type Svg from 'react-native-svg';
import { t } from '../metinler';
import { KART_GENISLIK, KART_YUKSEKLIK, PaylasimCizimi, type Kart } from './PaylasimKarti';

const EKRAN_GENISLIK = 360; // görünmeyen çizimin boyu; görsel tam çözünürlükte alınır

async function gorseliPaylas(base64: string): Promise<void> {
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = `data:image/png;base64,${base64}`;
    a.download = 'kaza-defteri.png';
    a.click();
    return;
  }
  const dosya = new File(Paths.cache, `kaza-defteri-${Date.now()}.png`);
  dosya.create();
  dosya.write(base64, { encoding: 'base64' });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dosya.uri, { mimeType: 'image/png', dialogTitle: t('gunun.paylas') });
  } else {
    await Share.share({ url: dosya.uri });
  }
}

export function usePaylasim(): { paylas: (k: Kart) => void; hazirlaniyor: boolean; katman: ReactNode } {
  const [kart, setKart] = useState<Kart | null>(null);
  const ref = useRef<Svg>(null);

  useEffect(() => {
    if (!kart) return;
    let bitti = false;
    const bitir = (hata?: unknown) => {
      if (bitti) return;
      bitti = true;
      setKart(null);
      if (hata) Alert.alert(t('paylasim.hata'));
    };
    // Çizimin yerleşmesi için iki kare bekle.
    const zamanlayici = setTimeout(() => {
      const svg = ref.current;
      if (!svg) return bitir(new Error('svg yok'));
      try {
        svg.toDataURL(
          (base64) => {
            gorseliPaylas(base64)
              .then(() => bitir())
              .catch((e) => bitir(e));
          },
          { width: KART_GENISLIK, height: KART_YUKSEKLIK },
        );
      } catch (e) {
        bitir(e);
      }
    }, 120);
    const yedek = setTimeout(() => bitir(), 15000);
    return () => {
      clearTimeout(zamanlayici);
      clearTimeout(yedek);
    };
  }, [kart]);

  const paylas = useCallback((k: Kart) => setKart(k), []);
  const katman = kart ? (
    <View style={{ position: 'absolute', left: -3000, top: 0 }} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <PaylasimCizimi ref={ref} kart={kart} genislik={EKRAN_GENISLIK} />
    </View>
  ) : null;
  return { paylas, hazirlaniyor: kart !== null, katman };
}
