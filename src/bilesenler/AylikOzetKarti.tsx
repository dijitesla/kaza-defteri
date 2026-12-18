import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AY_ADLARI } from '../data/aylar';
import { ayOzeti, ozetBos } from '../logic/aylikOzet';
import { sayiBicimle } from '../logic/kazaHesap';
import { ayKaydir } from '../logic/takvim';
import { gunAyMetni } from '../logic/tarih';
import { t, VAKIT_ADLARI } from '../metinler';
import { buyukSayi, olcu, renk, yaziTipi } from '../tema';
import { KAZA_VAKITLERI, type GunlukDurum, type Islem } from '../types';
import { Simge } from './Simge';

/** Bir takvim ayının özeti; oklarla önceki aylara gidilir. */
export function AylikOzetKarti({
  islemler,
  gunluk,
  bugun,
  onPaylas,
}: {
  islemler: Islem[];
  gunluk: GunlukDurum;
  bugun: string;
  onPaylas?: (ay: string, n: number) => void;
}) {
  const [y, a] = bugun.split('-').map(Number);
  const [ay, setAy] = useState({ yil: y, ay: a - 1 });
  const buAy = ay.yil === y && ay.ay === a - 1;
  const o = useMemo(() => ayOzeti(islemler, gunluk, ay.yil, ay.ay), [islemler, gunluk, ay]);

  return (
    <View style={stil.kart}>
      <View style={stil.ust}>
        <View>
          <Text style={stil.etiket}>{t('gecmis.aylik')}</Text>
          <Text style={stil.baslik}>
            {AY_ADLARI[ay.ay]} {ay.yil}
          </Text>
        </View>
        <View style={stil.oklar}>
          <Pressable
            onPress={() => setAy((x) => ayKaydir(x.yil, x.ay, -1))}
            accessibilityRole="button"
            accessibilityLabel={t('takvim.onceki')}
            hitSlop={8}
            style={stil.ok}
          >
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Simge ad="ok" renk={renk.metin} boyut={18} />
            </View>
          </Pressable>
          <Pressable
            onPress={() => setAy((x) => ayKaydir(x.yil, x.ay, 1))}
            disabled={buAy}
            accessibilityRole="button"
            accessibilityLabel={t('takvim.sonraki')}
            accessibilityState={{ disabled: buAy }}
            hitSlop={8}
            style={[stil.ok, buAy && { opacity: 0.3 }]}
          >
            <Simge ad="ok" renk={renk.metin} boyut={18} />
          </Pressable>
        </View>
      </View>

      {ozetBos(o) ? (
        <Text style={stil.bos}>{t('gecmis.aylikBos')}</Text>
      ) : (
        <>
          <View style={stil.izgara}>
            <Kutu etiket={t('gecmis.aylikKaza')} sayi={o.kaza} vurgu />
            <Kutu etiket={t('gecmis.aylikVakit')} sayi={o.kilindi} />
            <Kutu etiket={t('gecmis.aylikTamGun')} sayi={o.tamGun} />
            <Kutu etiket={t('gecmis.aylikSeri')} sayi={o.enUzunSeri} />
          </View>
          {o.kaza > 0 ? (
            <View style={stil.vakitler}>
              {KAZA_VAKITLERI.map((v) => (
                <View key={v} style={stil.vakit}>
                  <Text style={stil.vakitSayi} maxFontSizeMultiplier={1.3}>
                    {sayiBicimle(o.kazaVakit[v])}
                  </Text>
                  <Text style={stil.vakitAd} maxFontSizeMultiplier={1.3}>
                    {VAKIT_ADLARI[v]}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          {o.kilinamadi > 0 ? <Text style={stil.not}>{t('gecmis.aylikKilinamadi', { n: o.kilinamadi })}</Text> : null}
          {o.enCokKazaGunu ? (
            <Text style={stil.not}>{t('gecmis.aylikEnCok', { tarih: gunAyMetni(o.enCokKazaGunu.gun), n: o.enCokKazaGunu.kaza })}</Text>
          ) : null}
          {onPaylas && o.kaza > 0 ? (
            <Pressable
              onPress={() => onPaylas(AY_ADLARI[ay.ay], o.kaza)}
              accessibilityRole="button"
              style={({ pressed }) => [stil.paylas, pressed && { opacity: 0.7 }]}
            >
              <Text style={stil.paylasMetin}>{t('paylasim.ilerlemeDugme')}</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}

function Kutu({ etiket, sayi, vurgu }: { etiket: string; sayi: number; vurgu?: boolean }) {
  return (
    <View style={stil.kutu}>
      <Text style={[buyukSayi, stil.kutuSayi, vurgu && { color: renk.onay }]}>{sayiBicimle(sayi)}</Text>
      <Text style={stil.kutuEtiket}>{etiket}</Text>
    </View>
  );
}

const stil = StyleSheet.create({
  kart: { backgroundColor: renk.kart, borderRadius: olcu.kartYaricap, padding: 14, gap: 10 },
  ust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  etiket: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
  baslik: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.metin },
  oklar: { flexDirection: 'row', gap: 6 },
  ok: { width: 34, height: 34, borderRadius: 17, backgroundColor: renk.zemin, alignItems: 'center', justifyContent: 'center' },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kutu: { flexBasis: '47%', flexGrow: 1, backgroundColor: renk.zemin, borderRadius: olcu.kartYaricap - 4, padding: 12 },
  kutuSayi: { fontSize: 24, lineHeight: 30 },
  kutuEtiket: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
  vakitler: { flexDirection: 'row', justifyContent: 'space-between' },
  vakit: { alignItems: 'center', flex: 1 },
  vakitSayi: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.metin, fontVariant: ['tabular-nums'] },
  vakitAd: { fontFamily: yaziTipi.normal, fontSize: 11, color: renk.ikincilMetin },
  not: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.ikincilMetin, lineHeight: 19 },
  paylas: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: renk.gece,
  },
  paylasMetin: { fontFamily: yaziTipi.kalin, fontSize: 13, color: renk.altin },
  bos: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.ikincilMetin },
});
