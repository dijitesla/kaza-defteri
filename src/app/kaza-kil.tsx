import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GeriAlCubugu, useGeriAlCubugu } from '../bilesenler/GeriAlCubugu';
import { Ekran } from '../bilesenler/Ekran';
import { donemdeKilinan, toplam } from '../logic/islemler';
import { sayiBicimle } from '../logic/kazaHesap';
import { t, VAKIT_ADLARI } from '../metinler';
import { buyukSayi, olcu, renk, yaziTipi } from '../tema';
import { KAZA_VAKITLERI, VAKITLER, type KazaVakit } from '../types';
import { useVeri } from '../veri';

const VURGU_MS = 1200;

export default function KazaKil() {
  const { veri, kazaKil, geriAl } = useVeri();
  const { cubuk, goster, kapat } = useGeriAlCubugu();
  const [vurgulu, setVurgulu] = useState<KazaVakit | null>(null);
  const vurguZamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (vurguZamanlayici.current) clearTimeout(vurguZamanlayici.current);
  }, []);

  // Şafii'de vitir yok (SPEC 2.5).
  const vakitler = veri.ayarlar.mezhep === 'hanefi' ? KAZA_VAKITLERI : VAKITLER;
  const kalan = veri.kaza.kalan;
  const toplamKalan = toplam(kalan);
  const toplamIlk = vakitler.reduce((a, v) => a + veri.kaza.ilkBorc[v], 0);
  const yuzde = toplamIlk > 0 ? Math.min(100, Math.round(((toplamIlk - toplamKalan) / toplamIlk) * 100)) : 0;
  const simdi = new Date();
  const bugunKilinan = donemdeKilinan(
    veri.islemler,
    new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()),
    new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1),
  );

  const kil = (v: KazaVakit) => {
    const id = kazaKil(v);
    if (!id) return;
    setVurgulu(v);
    if (vurguZamanlayici.current) clearTimeout(vurguZamanlayici.current);
    vurguZamanlayici.current = setTimeout(() => setVurgulu(null), VURGU_MS);
    goster(t('kaza.kaydedildi', { Vakit: VAKIT_ADLARI[v] }), id);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '', headerBackTitle: t('sekme.bugun') }} />
      <Ekran baslik={t('kaza.baslik')}>
        {toplamIlk > 0 ? (
          <View style={stil.ozet}>
            <View style={stil.ozetUst}>
              <Text style={stil.ozetYuzde}>{t('gecmis.tamamlandi', { n: yuzde })}</Text>
              <Text style={stil.ozetBugun}>{t('kaza.bugunKilinan', { n: bugunKilinan })}</Text>
            </View>
            <View style={stil.ozetCubuk}>
              <View style={[stil.ozetDolu, { width: `${yuzde}%` }]} />
            </View>
          </View>
        ) : null}

        {toplamKalan === 0 ? (
          <Text style={stil.tebrik}>{t('kaza.hepsiBitti')}</Text>
        ) : (
          <Text style={stil.soru}>{t('kaza.soru')}</Text>
        )}

        <View style={stil.izgara}>
          {vakitler.map((v) => {
            const bitti = kalan[v] === 0;
            const hit = vurgulu === v;
            return (
              <KazaKutusu
                key={v}
                ad={VAKIT_ADLARI[v]}
                kalan={kalan[v]}
                ilk={veri.kaza.ilkBorc[v]}
                hit={hit}
                bitti={bitti}
                onKil={() => kil(v)}
              />
            );
          })}
        </View>

        {cubuk ? (
          <GeriAlCubugu
            metin={cubuk.metin}
            onGeriAl={() => {
              if (cubuk.islemId) geriAl(cubuk.islemId);
              setVurgulu(null);
              kapat();
            }}
          />
        ) : null}

        <View style={stil.altSatir}>
          <Text style={stil.toplam}>{t('kaza.toplam', { n: sayiBicimle(toplamKalan) })}</Text>
          <Pressable onPress={() => router.navigate('/gecmis')} accessibilityRole="link" hitSlop={10} style={stil.baglanti}>
            <Text style={stil.baglantiMetin}>{t('kaza.gecmis')}</Text>
          </Pressable>
        </View>
      </Ekran>
    </>
  );
}

function KazaKutusu(p: { ad: string; kalan: number; ilk: number; hit: boolean; bitti: boolean; onKil: () => void }) {
  const olcek = useSharedValue(1);
  const sayiOlcek = useSharedValue(1);
  useEffect(() => {
    if (!p.hit) return;
    olcek.value = withSequence(withTiming(0.96, { duration: 70 }), withSpring(1, { damping: 8 }));
    sayiOlcek.value = withSequence(withTiming(1.12, { duration: 90 }), withSpring(1, { damping: 10 }));
  }, [p.hit, p.kalan, olcek, sayiOlcek]);
  const kutuStil = useAnimatedStyle(() => ({ transform: [{ scale: olcek.value }] }));
  const sayiStil = useAnimatedStyle(() => ({ transform: [{ scale: sayiOlcek.value }] }));
  const oran = p.ilk > 0 ? Math.min(1, (p.ilk - p.kalan) / p.ilk) : 0;

  return (
    <Animated.View style={[stil.kutu, p.hit && stil.kutuHit, kutuStil]}>
      <Text style={stil.kutuAd}>{p.ad}</Text>
      <Animated.Text style={[buyukSayi, stil.kutuSayi, sayiStil, { transformOrigin: 'left' }]}>{sayiBicimle(p.kalan)}</Animated.Text>
      <Text style={stil.kutuAlt}>{p.bitti ? t('kaza.bitti') : t('kaza.kalan')}</Text>
      {p.ilk > 0 ? (
        <View style={stil.kutuCubuk}>
          <View style={[stil.kutuDolu, { width: `${Math.round(oran * 100)}%` }, p.bitti && { backgroundColor: renk.onay }]} />
        </View>
      ) : null}
      <Pressable
        onPress={p.onKil}
        disabled={p.bitti}
        accessibilityRole="button"
        accessibilityLabel={`${p.ad} +1`}
        accessibilityState={{ disabled: p.bitti }}
        hitSlop={6}
        style={({ pressed }) => [
          stil.arti,
          p.hit && { backgroundColor: renk.onay },
          p.bitti && { opacity: 0.3 },
          pressed && { opacity: 0.75, transform: [{ scale: 0.92 }] },
        ]}
      >
        <Text style={stil.artiMetin}>{p.hit ? '✓' : '+1'}</Text>
      </Pressable>
    </Animated.View>
  );
}

const stil = StyleSheet.create({
  ozet: { backgroundColor: renk.gece, borderRadius: olcu.kartYaricap, padding: 14, gap: 10 },
  ozetUst: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  ozetYuzde: { fontFamily: yaziTipi.baslik, fontSize: 20, color: renk.beyaz },
  ozetBugun: { fontFamily: yaziTipi.kalin, fontSize: 13, color: renk.altin },
  ozetCubuk: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  ozetDolu: { height: 8, borderRadius: 4, backgroundColor: renk.altin },
  kutuCubuk: { height: 4, borderRadius: 2, backgroundColor: renk.zemin, overflow: 'hidden', marginTop: 8, marginRight: -48 },
  kutuDolu: { height: 4, borderRadius: 2, backgroundColor: renk.altin },
  soru: { fontFamily: yaziTipi.normal, fontSize: 14, color: renk.ikincilMetin },
  tebrik: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.onay, lineHeight: 22 },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kutu: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: renk.kart,
    borderRadius: olcu.kartYaricap,
    padding: 12,
    paddingRight: 60,
    minHeight: 96,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  kutuHit: { borderColor: renk.onay },
  kutuAd: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.metin },
  kutuSayi: { fontSize: 26, lineHeight: 34 },
  kutuAlt: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
  arti: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: olcu.dokunmaMin,
    height: olcu.dokunmaMin,
    borderRadius: olcu.dokunmaMin / 2,
    backgroundColor: renk.gece,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artiMetin: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.beyaz },
  altSatir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  toplam: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.metin, flexShrink: 1 },
  baglanti: { minHeight: olcu.dokunmaMin, justifyContent: 'center' },
  baglantiMetin: { fontFamily: yaziTipi.normal, fontSize: 14, color: renk.ikincilMetin, textDecorationLine: 'underline' },
});
