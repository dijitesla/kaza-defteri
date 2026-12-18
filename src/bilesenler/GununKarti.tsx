import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { GununIcerigi } from '../logic/gunun';
import { t, type MetinAnahtari } from '../metinler';
import { olcu, renk, yaziTipi } from '../tema';

const ETIKET: Record<GununIcerigi['tur'], MetinAnahtari> = {
  ayet: 'gunun.ayet',
  hadis: 'gunun.hadis',
  dua: 'gunun.dua',
  esma: 'gunun.esma',
};
const KISA_SATIR = 6;
const UZUN_METIN = 260;

/** Ana ekranda günün ayeti, hadisi, duası ya da esması; paylaş düğmesiyle. */
export function GununKarti({ icerik, onPaylas, paylasiliyor }: { icerik: GununIcerigi; onPaylas: () => void; paylasiliyor?: boolean }) {
  const [acik, setAcik] = useState(false);
  useEffect(() => setAcik(false), [icerik]);
  const uzun = icerik.metin.length > UZUN_METIN;

  return (
    <View style={stil.kart}>
      <View style={stil.ust}>
        <Text style={stil.etiket}>{t(ETIKET[icerik.tur])}</Text>
        <Pressable
          onPress={onPaylas}
          disabled={paylasiliyor}
          accessibilityRole="button"
          hitSlop={8}
          style={({ pressed }) => [stil.paylas, (pressed || paylasiliyor) && { opacity: 0.6 }]}
        >
          <Text style={stil.paylasMetin}>{t('gunun.paylas')}</Text>
        </Pressable>
      </View>
      {icerik.arapca ? <Text style={stil.arapca}>{icerik.arapca}</Text> : null}
      {icerik.baslik ? <Text style={stil.baslik}>{icerik.baslik}</Text> : null}
      <Pressable onPress={uzun ? () => setAcik((a) => !a) : undefined} accessibilityRole={uzun ? 'button' : undefined}>
        <Text style={stil.metin} numberOfLines={uzun && !acik ? KISA_SATIR : undefined}>
          {icerik.metin}
        </Text>
      </Pressable>
      <View style={stil.alt}>
        <Text style={stil.kaynak}>{icerik.kaynak}</Text>
        {uzun ? (
          <Text style={stil.devami} onPress={() => setAcik((a) => !a)}>
            {acik ? t('hadis.kisalt') : t('hadis.devami')}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const stil = StyleSheet.create({
  kart: { backgroundColor: renk.gece, borderRadius: olcu.kartYaricap + 2, padding: 16, gap: 8 },
  ust: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  etiket: { fontFamily: yaziTipi.kalin, fontSize: 12, color: renk.altin, letterSpacing: 1, textTransform: 'uppercase' },
  paylas: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: renk.altin },
  paylasMetin: { fontFamily: yaziTipi.kalin, fontSize: 12, color: renk.altin },
  arapca: { fontSize: 40, color: renk.altin, textAlign: 'center', marginVertical: 4 },
  baslik: { fontFamily: yaziTipi.baslik, fontSize: 20, color: renk.beyaz },
  metin: { fontFamily: yaziTipi.normal, fontSize: 15, lineHeight: 23, color: renk.beyaz },
  alt: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kaynak: { fontFamily: yaziTipi.kalin, fontSize: 12, color: renk.koyuUstuSoluk, flex: 1 },
  devami: { fontFamily: yaziTipi.kalin, fontSize: 12, color: renk.altin, textDecorationLine: 'underline' },
});
