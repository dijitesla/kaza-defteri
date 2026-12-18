import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AltEkran } from '../bilesenler/AltEkran';
import { Dugme } from '../bilesenler/Dugme';
import { ESMA } from '../data/esma';
import { depolama } from '../depolama';
import {
  bosEsmaDurumu,
  calismaSerisi,
  cevapla,
  ogrenilenSayisi,
  soruOlustur,
  TUR_SORU,
  type EsmaOgrenDurumu,
} from '../logic/esmaOgren';
import { gunAnahtari } from '../logic/tarih';
import { t } from '../metinler';
import { olcu, renk, yaziTipi } from '../tema';

/** Esmaü'l-Hüsna öğrenme: 10 soruluk turlar, dört seçenek. */
export default function EsmaOgren() {
  const [d, setD] = useState<EsmaOgrenDurumu | null>(null);
  const [tohum, setTohum] = useState(() => Math.floor(Math.random() * 1e9) + 1);
  const [secim, setSecim] = useState<number | null>(null);
  const [soruNo, setSoruNo] = useState(0);
  const [dogruSayisi, setDogruSayisi] = useState(0);
  const bugun = gunAnahtari(new Date());

  useEffect(() => {
    depolama.esmaOku().then(setD).catch(() => setD(bosEsmaDurumu()));
  }, []);

  // Soru, cevaplanana kadar sabit kalır (durum değişse de).
  const soru = useMemo(() => (d ? soruOlustur(d, tohum) : null), [tohum, d === null]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!d || !soru) return <AltEkran baslik={t('esmaOgren.baslik')}>{null}</AltEkran>;

  const turBitti = soruNo >= TUR_SORU;
  const ogrenilen = ogrenilenSayisi(d);
  const seri = calismaSerisi(d, bugun);

  const sec = (i: number) => {
    if (secim !== null) return;
    setSecim(i);
    const dogru = i === soru.dogru;
    if (dogru) setDogruSayisi((n) => n + 1);
    Haptics.notificationAsync(dogru ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
    const yeni = cevapla(d, soru.esma.sira, dogru, bugun);
    setD(yeni);
    depolama.esmaYaz(yeni).catch(() => {});
  };

  const sonraki = () => {
    setSecim(null);
    setSoruNo((n) => n + 1);
    setTohum((x) => (x * 1103515245 + 12345) % 2147483647 || 1);
  };

  const yeniTur = () => {
    setSecim(null);
    setSoruNo(0);
    setDogruSayisi(0);
    setTohum((x) => (x * 1103515245 + 12345) % 2147483647 || 1);
  };

  return (
    <AltEkran baslik={t('esmaOgren.baslik')}>
      <View style={stil.ozet}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={stil.ozetMetin}>{t('esmaOgren.ogrenilen', { n: ogrenilen, toplam: ESMA.length })}</Text>
          <View style={stil.cubuk}>
            <View style={[stil.dolu, { width: `${Math.round((ogrenilen / ESMA.length) * 100)}%` }]} />
          </View>
        </View>
        {seri > 0 ? <Text style={stil.seri}>{t('esmaOgren.seri', { n: seri })}</Text> : null}
      </View>

      {turBitti ? (
        <View style={stil.kart}>
          <Text style={stil.bitti}>{t('esmaOgren.turBitti', { n: dogruSayisi, toplam: TUR_SORU })}</Text>
          <Dugme metin={t('esmaOgren.yeniTur')} onPress={yeniTur} />
        </View>
      ) : (
        <Animated.View key={`${tohum}`} entering={FadeInDown.duration(220)} style={stil.kart}>
          <Text style={stil.sayac}>{t('esmaOgren.soru', { n: soruNo + 1, toplam: TUR_SORU })}</Text>
          {soru.tur === 'anlam' ? (
            <>
              <Text style={stil.arapca}>{soru.esma.arapca}</Text>
              <Text style={stil.ad}>{soru.esma.ad}</Text>
              <Text style={stil.istek}>{t('esmaOgren.anlamSor')}</Text>
            </>
          ) : (
            <>
              <Text style={stil.anlam}>“{soru.esma.anlam}”</Text>
              <Text style={stil.istek}>{t('esmaOgren.isimSor')}</Text>
            </>
          )}
          <View style={stil.secenekler}>
            {soru.secenekler.map((s, i) => {
              const dogru = secim !== null && i === soru.dogru;
              const yanlis = secim === i && i !== soru.dogru;
              return (
                <Pressable
                  key={s}
                  onPress={() => sec(i)}
                  disabled={secim !== null}
                  accessibilityRole="button"
                  accessibilityState={{ selected: secim === i }}
                  style={({ pressed }) => [
                    stil.secenek,
                    dogru && { backgroundColor: renk.onayZemin, borderColor: renk.onay },
                    yanlis && { backgroundColor: renk.kilinamadiZemin, borderColor: renk.kilinamadi },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={[stil.secenekMetin, soru.tur === 'isim' && stil.secenekIsim]}>{s}</Text>
                </Pressable>
              );
            })}
          </View>
          {secim !== null ? (
            <>
              <Text style={[stil.geri, { color: secim === soru.dogru ? renk.onay : renk.kilinamadi }]}>
                {secim === soru.dogru ? t('esmaOgren.dogru') : t('esmaOgren.yanlis', { ad: soru.esma.ad, anlam: soru.esma.anlam })}
              </Text>
              <Dugme metin={soruNo + 1 >= TUR_SORU ? t('esmaOgren.bitir') : t('esmaOgren.sonraki')} onPress={sonraki} />
            </>
          ) : null}
        </Animated.View>
      )}
      <Text style={stil.not}>{t('rehber.esmaKaynak')}</Text>
    </AltEkran>
  );
}

const stil = StyleSheet.create({
  ozet: { backgroundColor: renk.gece, borderRadius: olcu.kartYaricap, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  ozetMetin: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.beyaz },
  cubuk: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  dolu: { height: 6, borderRadius: 3, backgroundColor: renk.altin },
  seri: { fontFamily: yaziTipi.kalin, fontSize: 12, color: renk.altin },
  kart: { backgroundColor: renk.kart, borderRadius: olcu.kartYaricap, padding: 16, gap: 12 },
  sayac: { fontFamily: yaziTipi.kalin, fontSize: 12, color: renk.ikincilMetin },
  arapca: { fontSize: 46, color: renk.altin, textAlign: 'center' },
  ad: { fontFamily: yaziTipi.baslik, fontSize: 26, color: renk.metin, textAlign: 'center' },
  anlam: { fontFamily: yaziTipi.baslik, fontSize: 20, color: renk.metin, textAlign: 'center', lineHeight: 28 },
  istek: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.ikincilMetin, textAlign: 'center' },
  secenekler: { gap: 8 },
  secenek: {
    minHeight: olcu.dokunmaMin + 4,
    borderRadius: olcu.dugmeYaricap,
    borderWidth: 1.5,
    borderColor: renk.pasifCizgi,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  secenekMetin: { fontFamily: yaziTipi.normal, fontSize: 14, color: renk.metin, lineHeight: 20 },
  secenekIsim: { fontFamily: yaziTipi.kalin, fontSize: 16, textAlign: 'center' },
  geri: { fontFamily: yaziTipi.kalin, fontSize: 14, lineHeight: 20 },
  bitti: { fontFamily: yaziTipi.baslik, fontSize: 22, color: renk.metin, textAlign: 'center', lineHeight: 30 },
  not: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
});
