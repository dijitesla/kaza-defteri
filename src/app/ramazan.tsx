import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AltEkran } from '../bilesenler/AltEkran';
import { Simge } from '../bilesenler/Simge';
import { depolama } from '../depolama';
import { ramazanGunu } from '../logic/diniGun';
import { bosHatim, type HatimDurumu } from '../logic/hatim';
import { mukabelePlani, ramazanGunlugu, ramazanOzeti } from '../logic/ramazanGunlugu';
import { gunAnahtari } from '../logic/tarih';
import type { TeravihDurumu } from '../logic/teravih';
import { t } from '../metinler';
import { buyukSayi, olcu, renk, yaziTipi } from '../tema';
import { useSimdi } from '../useSimdi';
import { useVeri } from '../veri';

/** Ramazan günlüğü: her gün oruç, teravih ve okunan sayfa; Ramazan'da bir hatim planı. */
export default function Ramazan() {
  const { veri } = useVeri();
  const bugun = gunAnahtari(useSimdi());
  const r = ramazanGunu(bugun);
  const [hatim, setHatim] = useState<HatimDurumu>(bosHatim);
  const [teravih, setTeravih] = useState<TeravihDurumu>([]);
  useFocusEffect(
    useCallback(() => {
      depolama.hatimOku().then(setHatim).catch(() => {});
      depolama.teravihOku().then(setTeravih).catch(() => {});
    }, []),
  );

  if (!r) {
    return (
      <AltEkran baslik={t('ramazanGunlugu.baslik')}>
        <Text style={stil.bos}>{t('ramazanGunlugu.disinda')}</Text>
      </AltEkran>
    );
  }

  const satirlar = ramazanGunlugu(r, bugun, veri.ramazan, teravih, hatim);
  const o = ramazanOzeti(satirlar);
  const p = mukabelePlani(r, bugun, hatim);

  return (
    <AltEkran baslik={t('ramazanGunlugu.baslik')}>
      <View style={stil.ozet}>
        <Kutu sayi={o.oruc} etiket={t('ramazanGunlugu.oruc')} />
        <Kutu sayi={o.teravih} etiket={t('ramazanGunlugu.teravih')} />
        <Kutu sayi={o.sayfa} etiket={t('ramazanGunlugu.sayfa')} />
      </View>

      <View style={stil.kart}>
        <Text style={stil.baslik}>{t('ramazanGunlugu.mukabele')}</Text>
        <Text style={stil.alt}>{t('ramazanGunlugu.mukabeleAlt', { n: p.gunlukHedef })}</Text>
        <View style={stil.cubuk}>
          <View style={[stil.beklenen, { width: `${Math.round((p.beklenen / 604) * 100)}%` }]} />
          <View style={[stil.dolu, { width: `${p.yuzde}%` }]} />
        </View>
        <Text style={stil.alt}>{t('ramazanGunlugu.mukabeleDurum', { okunan: p.okunan, beklenen: p.beklenen })}</Text>
        <Text style={[stil.durum, { color: p.fark >= 0 ? renk.onay : renk.vurguSari }]}>
          {p.fark >= 0 ? t('ramazanGunlugu.yolunda') : t('ramazanGunlugu.geride', { n: -p.fark })}
        </Text>
        <Pressable onPress={() => router.push('/hatim')} accessibilityRole="button" style={({ pressed }) => [stil.dugme, pressed && { opacity: 0.85 }]}>
          <Text style={stil.dugmeMetin}>{t('ramazanGunlugu.okumaya')}</Text>
        </Pressable>
      </View>

      <View style={stil.kart}>
        <Text style={stil.baslik}>{t('ramazanGunlugu.gunler')}</Text>
        <View style={stil.izgara}>
          {satirlar.map((s) => (
            <View key={s.tarih} style={[stil.gun, s.tarih === bugun && stil.bugun, s.gelecek && { opacity: 0.4 }]}>
              <Text style={stil.gunNo}>{s.no}</Text>
              <View style={stil.isaretler}>
                <View style={[stil.nokta, s.oruc === 'tuttu' && { backgroundColor: renk.onay }, s.oruc === 'tutamadi' && { backgroundColor: renk.kilinamadi }]} />
                <View style={[stil.nokta, s.teravih && { backgroundColor: renk.altin }]} />
                <View style={[stil.nokta, s.sayfa > 0 && { backgroundColor: renk.vurguMavi }]} />
              </View>
            </View>
          ))}
        </View>
        <View style={stil.aciklama}>
          <Aciklama renkKodu={renk.onay} metin={t('ramazanGunlugu.oruc')} />
          <Aciklama renkKodu={renk.altin} metin={t('ramazanGunlugu.teravih')} />
          <Aciklama renkKodu={renk.vurguMavi} metin={t('ramazanGunlugu.kuran')} />
        </View>
      </View>
    </AltEkran>
  );
}

function Kutu({ sayi, etiket }: { sayi: number; etiket: string }) {
  return (
    <View style={stil.kutu}>
      <Text style={[buyukSayi, stil.kutuSayi]}>{sayi}</Text>
      <Text style={stil.kutuEtiket}>{etiket}</Text>
    </View>
  );
}

function Aciklama({ renkKodu, metin }: { renkKodu: string; metin: string }) {
  return (
    <View style={stil.aciklamaOge}>
      <View style={[stil.nokta, { backgroundColor: renkKodu }]} />
      <Text style={stil.aciklamaMetin}>{metin}</Text>
    </View>
  );
}

const stil = StyleSheet.create({
  bos: { fontFamily: yaziTipi.normal, fontSize: 14, color: renk.ikincilMetin, lineHeight: 21 },
  ozet: { flexDirection: 'row', gap: 10 },
  kutu: { flex: 1, backgroundColor: renk.gece, borderRadius: olcu.kartYaricap, padding: 12, alignItems: 'center' },
  kutuSayi: { fontSize: 26, lineHeight: 32, color: renk.altin },
  kutuEtiket: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.koyuUstuSoluk, textAlign: 'center' },
  kart: { backgroundColor: renk.kart, borderRadius: olcu.kartYaricap, padding: 16, gap: 8 },
  baslik: { fontFamily: yaziTipi.baslik, fontSize: 18, color: renk.metin },
  alt: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.ikincilMetin, lineHeight: 19 },
  cubuk: { height: 10, borderRadius: 5, backgroundColor: renk.zemin, overflow: 'hidden' },
  beklenen: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: renk.altinZemin },
  dolu: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: renk.altin, borderRadius: 5 },
  durum: { fontFamily: yaziTipi.kalin, fontSize: 14 },
  dugme: { backgroundColor: renk.gece, borderRadius: olcu.dugmeYaricap, minHeight: olcu.dokunmaMin, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  dugmeMetin: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.altin },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  gun: { width: '13%', flexGrow: 1, aspectRatio: 1, borderRadius: 10, backgroundColor: renk.zemin, alignItems: 'center', justifyContent: 'center', gap: 4 },
  bugun: { borderWidth: 2, borderColor: renk.altin },
  gunNo: { fontFamily: yaziTipi.kalin, fontSize: 13, color: renk.metin },
  isaretler: { flexDirection: 'row', gap: 3 },
  nokta: { width: 6, height: 6, borderRadius: 3, backgroundColor: renk.pasifCizgi },
  aciklama: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 },
  aciklamaOge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aciklamaMetin: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
});
