import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { HaftaninOzeti } from '../logic/islemler';
import { sayiBicimle } from '../logic/kazaHesap';
import { gunAyMetni, gunAnahtari } from '../logic/tarih';
import { t } from '../metinler';
import { buyukSayi, olcu, renk, yaziTipi } from '../tema';

/** Bu haftanın (Pazartesi–Pazar) özeti; Pazar akşamı gelen haftalık özet bildirimi buraya açılır. */
export function HaftaOzetiKarti({ o, onPaylas }: { o: HaftaninOzeti; onPaylas?: () => void }) {
  return (
    <View style={stil.kart}>
      <View>
        <Text style={stil.etiket}>{t('gecmis.haftaOzet')}</Text>
        <Text style={stil.baslik}>
          {t('gecmis.haftaAralik', { bas: gunAyMetni(gunAnahtari(o.bas)), son: gunAyMetni(gunAnahtari(o.son)) })}
        </Text>
      </View>
      <View style={stil.izgara}>
        <Kutu etiket={t('gecmis.haftaVakit')} sayi={o.vakit} vurgu />
        <Kutu etiket={t('gecmis.haftaKaza')} sayi={o.kaza} />
        <Kutu etiket={t('gecmis.haftaTamGun')} sayi={o.tamGun} />
        <Kutu etiket={t('gecmis.haftaTesbihat')} sayi={o.tesbihatGunu} />
      </View>
      {onPaylas && (o.vakit > 0 || o.kaza > 0) ? (
        <Pressable onPress={onPaylas} accessibilityRole="button" style={({ pressed }) => [stil.paylas, pressed && { opacity: 0.7 }]}>
          <Text style={stil.paylasMetin}>{t('paylasim.haftaDugme')}</Text>
        </Pressable>
      ) : null}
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
  etiket: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
  baslik: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.metin },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kutu: { flexBasis: '47%', flexGrow: 1, backgroundColor: renk.zemin, borderRadius: olcu.kartYaricap - 4, padding: 12 },
  kutuSayi: { fontSize: 24, lineHeight: 30 },
  kutuEtiket: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
  paylas: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: renk.gece },
  paylasMetin: { fontFamily: yaziTipi.kalin, fontSize: 13, color: renk.altin },
});
