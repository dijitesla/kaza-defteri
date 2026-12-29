import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Alert, AppState, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { AnahtarSatiri } from '../../bilesenler/AnahtarSatiri';
import { Dugme } from '../../bilesenler/Dugme';
import { Ekran } from '../../bilesenler/Ekran';
import { UyariKarti } from '../../bilesenler/UyariKarti';
import { Sayac } from '../../bilesenler/HesapFormu';
import { SaatSecici } from '../../bilesenler/SaatSecici';
import { Secenekler } from '../../bilesenler/Secenekler';
import { HEDEF_SECENEKLERI } from '../../logic/hedef';
import { bildirimIzniDurumu, bildirimIzniIste } from '../../bildirimler';
import { toplam } from '../../logic/islemler';
import { formulMetni, kazaHesapla, ayarlardanGirdi, sayiBicimle } from '../../logic/kazaHesap';
import { gunAnahtari, saatMetni, tamTarihMetni } from '../../logic/tarih';
import { girisZamani, gununVakitleri } from '../../logic/vakitler';
import { t, VAKIT_ADLARI } from '../../metinler';
import { olcu, renk, temaTercihi, yaziTipi } from '../../tema';
import { temaTercihiYaz, type TemaTercihi } from '../../temaTercihi';
import { DIL_ADLARI, dilTercihiOku, dilTercihiYaz, type DilTercihi } from '../../dilTercihi';
import { VAKITLER, type Ayarlar, type GirisSesi, type Vakit } from '../../types';
import { gizlilikSecenegiGerekli, gizlilikSecenekleriniAc } from '../../reklam';
import { arkadasinaOner, magazadaPuanla } from '../../puan';
import { yedekAl, yedekSec } from '../../yedekleme';
import { kesinAlarmIzniVar, kesinAlarmAyariniAc } from '../../../modules/kesin-alarm';
import { useVeri } from '../../veri';

type SoruDakika = Ayarlar['bildirim']['soruDakika'];
const DUZELTME_SINIRI = 10;


/** Play Store ve AdMob için yayımlanan gizlilik politikası (docs/gizlilik.html, GitHub Pages). */
const GIZLILIK_ADRESI = 'https://dijitesla.github.io/kaza-defteri/gizlilik.html';

export default function AyarlarEkrani() {
  const { veri, ayarlariGuncelle, yedektenYukle, bildirimleriYenile } = useVeri();
  const a = veri.ayarlar;
  const b = a.bildirim;
  const [izin, setIzin] = useState<{ izinVar: boolean; tekrarSorulabilir: boolean } | null>(null);
  const [saatAcik, setSaatAcik] = useState(false);
  const [yedekMesgul, setYedekMesgul] = useState(false);
  const [reklamGizlilik, setReklamGizlilik] = useState(false);
  const [tema, setTema] = useState<TemaTercihi>(temaTercihi);
  const [dilIlk] = useState<DilTercihi>(dilTercihiOku);
  const [dil, setDil] = useState<DilTercihi>(dilIlk);

  useEffect(() => {
    gizlilikSecenegiGerekli().then(setReklamGizlilik);
  }, []);

  // Android 12+: kesin alarm izni yoksa bildirimler dakikalarca gecikebilir.
  const [kesinAlarm, setKesinAlarm] = useState(true);
  const izniDenetle = useCallback(() => {
    bildirimIzniDurumu().then(setIzin).catch(() => {});
    setKesinAlarm(kesinAlarmIzniVar());
  }, []);
  const kesinAlarmAc = () => {
    if (!kesinAlarmAyariniAc()) Linking.openSettings();
  };
  useFocusEffect(izniDenetle);
  useEffect(() => {
    const abonelik = AppState.addEventListener('change', (d) => d === 'active' && izniDenetle());
    return () => abonelik.remove();
  }, [izniDenetle]);

  const izinVer = async () => {
    if (izin && !izin.tekrarSorulabilir) {
      await Linking.openSettings();
      return;
    }
    if (await bildirimIzniIste()) bildirimleriYenile();
    izniDenetle();
  };

  const bildirimDegistir = (d: Partial<Ayarlar['bildirim']>) =>
    ayarlariGuncelle((x) => ({ ...x, bildirim: { ...x.bildirim, ...d } }));

  const duzeltmeDegistir = (v: Vakit, n: number) =>
    ayarlariGuncelle((x) => ({ ...x, dakikaDuzeltme: { ...x.dakikaDuzeltme, [v]: n } }));

  const bugun = gunAnahtari(new Date());
  const vakitler = gununVakitleri(a.konum, bugun, a.dakikaDuzeltme);
  const hesap = kazaHesapla(ayarlardanGirdi(a), new Date());

  const yedegiAl = async () => {
    setYedekMesgul(true);
    try {
      await yedekAl(veri);
    } catch {
      // Paylaşma ekranı kapatıldı ya da açılamadı; veri değişmez.
    } finally {
      setYedekMesgul(false);
    }
  };

  const geriYukle = async () => {
    setYedekMesgul(true);
    let sonuc: Awaited<ReturnType<typeof yedekSec>>;
    try {
      sonuc = await yedekSec();
    } catch {
      sonuc = null;
    } finally {
      setYedekMesgul(false);
    }
    if (sonuc === 'iptal') return;
    if (!sonuc) {
      Alert.alert(t('yedek.hata'));
      return;
    }
    const { veri: yeni, tarih } = sonuc;
    Alert.alert(
      t('yedek.onayBaslik'),
      t('yedek.onayGovde', { n: sayiBicimle(toplam(yeni.kaza.kalan)), tarih: tamTarihMetni(new Date(tarih)) }),
      [
        { text: t('genel.vazgec'), style: 'cancel' },
        {
          text: t('yedek.onayDugme'),
          style: 'destructive',
          onPress: async () => {
            await yedektenYukle(yeni);
            Alert.alert(t('yedek.basarili'));
          },
        },
      ],
    );
  };

  return (
    <Ekran baslik={t('ayar.baslik')} reklam>
      {izin && !izin.izinVar ? (
        <UyariKarti metin={t('ayar.izinYok')} dugme={t('ayar.izinVer')} onPress={izinVer} />
      ) : null}
      {!kesinAlarm && izin?.izinVar ? (
        <UyariKarti metin={t('ayar.kesinAlarm')} dugme={t('ayar.kesinAlarmDugme')} onPress={kesinAlarmAc} />
      ) : null}

      <Bolum baslik={t('ayar.konum')}>
        <SatirDugme baslik={a.konum.ad} sag={t('ayar.konumDegistir')} onPress={() => router.push('/konum-sec')} />
      </Bolum>

      <Bolum baslik={t('ayar.kazaBilgileri')}>
        <SatirDugme
          baslik={formulMetni(hesap, a.ozelGun.acik)}
          alt={t('ayar.kazaBilgileriAlt')}
          sag="›"
          onPress={() => router.push('/kaza-bilgileri')}
        />
        <SatirDugme
          baslik={t('ayar.kazaDuzelt')}
          alt={t('ayar.kazaDuzeltAlt')}
          sag="›"
          onPress={() => router.push('/kaza-duzelt')}
        />
      </Bolum>

      <Bolum baslik={t('ayar.hedef')} alt={t('ayar.hedefAlt')}>
        <Secenekler<number>
          gorunum="cip"
          secenekler={HEDEF_SECENEKLERI.map((h) => ({ deger: h, etiket: h ? String(h) : t('ayar.hedefYok') }))}
          deger={a.gunlukHedef}
          onChange={(h) => ayarlariGuncelle((x) => ({ ...x, gunlukHedef: h }))}
        />
      </Bolum>

      <Bolum baslik={t('ayar.bildirimler')}>
        {VAKITLER.map((v) => (
          <AnahtarSatiri
            key={v}
            baslik={VAKIT_ADLARI[v]}
            alt={v === 'yatsi' ? t('hatirlat.yatsiAlt', { saat: b.yatsiSoruSaati }) : undefined}
            deger={b.vakitler[v]}
            onChange={(acik) => bildirimDegistir({ vakitler: { ...b.vakitler, [v]: acik } })}
          />
        ))}
        <AnahtarSatiri
          baslik={t('ayar.girisBildirimi')}
          alt={t('ayar.girisBildirimiAlt')}
          deger={b.girisBildirimi}
          onChange={(acik) => bildirimDegistir({ girisBildirimi: acik })}
        />
        {b.girisBildirimi ? (
          <>
            <Text style={stil.etiket}>{t('ayar.girisSesi')}</Text>
            <Secenekler<GirisSesi>
              gorunum="cip"
              secenekler={[
                { deger: 'ezan', etiket: t('ayar.sesEzan') },
                { deger: 'kisa', etiket: t('ayar.sesKisa') },
                { deger: 'titresim', etiket: t('ayar.sesTitresim') },
                { deger: 'sessiz', etiket: t('ayar.sesSessiz') },
              ]}
              deger={b.girisSesi}
              onChange={(s) => bildirimDegistir({ girisSesi: s })}
            />
          </>
        ) : null}
        <Text style={stil.etiket}>{t('ayar.soruZamani')}</Text>
        <Secenekler<SoruDakika>
          gorunum="cip"
          secenekler={([15, 30, 60] as const).map((n) => ({ deger: n, etiket: t('hatirlat.dk', { n }) }))}
          deger={b.soruDakika}
          onChange={(n) => bildirimDegistir({ soruDakika: n })}
        />
        <SatirDugme baslik={t('ayar.yatsiSaati')} sag={b.yatsiSoruSaati} onPress={() => setSaatAcik(true)} />
        <SaatSecici
          baslik={t('ayar.yatsiSaati')}
          acik={saatAcik}
          deger={b.yatsiSoruSaati}
          onKapat={() => setSaatAcik(false)}
          onSec={(s) => bildirimDegistir({ yatsiSoruSaati: s })}
        />
        <Text style={stil.etiket}>{t('ayar.yaklasma')}</Text>
        <Text style={stil.not}>{t('ayar.yaklasmaAlt')}</Text>
        <Secenekler<Ayarlar['bildirim']['yaklasmaDakika']>
          gorunum="cip"
          secenekler={([0, 10, 15, 30, 45] as const).map((n) => ({ deger: n, etiket: n ? t('hatirlat.dk', { n }) : t('ayar.kapali') }))}
          deger={b.yaklasmaDakika}
          onChange={(n) => bildirimDegistir({ yaklasmaDakika: n })}
        />
        <Text style={stil.etiket}>{t('ayar.sahur')}</Text>
        <Text style={stil.not}>{t('ayar.sahurAlt')}</Text>
        <Secenekler<Ayarlar['bildirim']['sahurDakika']>
          gorunum="cip"
          secenekler={([0, 30, 45, 60] as const).map((n) => ({ deger: n, etiket: n ? t('hatirlat.dk', { n }) : t('ayar.kapali') }))}
          deger={b.sahurDakika}
          onChange={(n) => bildirimDegistir({ sahurDakika: n })}
        />
        <AnahtarSatiri
          baslik={t('ayar.diniGunBildirimi')}
          alt={t('ayar.diniGunBildirimiAlt')}
          deger={b.diniGunBildirimi}
          onChange={(acik) => bildirimDegistir({ diniGunBildirimi: acik })}
        />
        <AnahtarSatiri
          baslik={t('ayar.cumaBildirimi')}
          alt={t('ayar.cumaBildirimiAlt')}
          deger={b.cumaBildirimi}
          onChange={(acik) => bildirimDegistir({ cumaBildirimi: acik })}
        />
        {Platform.OS === 'android' ? (
          <AnahtarSatiri
            baslik={t('ayar.kaliciVakit')}
            alt={t('ayar.kaliciVakitAlt')}
            deger={b.kaliciVakit}
            onChange={(acik) => bildirimDegistir({ kaliciVakit: acik })}
          />
        ) : null}
        <AnahtarSatiri
          baslik={t('ayar.gununBildirimi')}
          alt={t('ayar.gununBildirimiAlt')}
          deger={b.gununBildirimi}
          onChange={(acik) => bildirimDegistir({ gununBildirimi: acik })}
        />
        <AnahtarSatiri
          baslik={t('ayar.tesbihatOner')}
          alt={t('ayar.tesbihatOnerAlt')}
          deger={a.tesbihatOner}
          onChange={(acik) => ayarlariGuncelle((x) => ({ ...x, tesbihatOner: acik }))}
        />
        <AnahtarSatiri
          baslik={t('ayar.haftalikOzet')}
          alt={t('ayar.haftalikOzetAlt')}
          deger={b.haftalikOzet}
          onChange={(acik) => bildirimDegistir({ haftalikOzet: acik })}
        />
        <AnahtarSatiri
          baslik={t('ayar.aylikOzet')}
          alt={t('ayar.aylikOzetAlt')}
          deger={b.aylikOzet}
          onChange={(acik) => bildirimDegistir({ aylikOzet: acik })}
        />
        {a.gunlukHedef > 0 ? (
          <AnahtarSatiri
            baslik={t('ayar.kazaHatirlatma')}
            alt={t('ayar.kazaHatirlatmaAlt')}
            deger={b.kazaHatirlatma}
            onChange={(acik) => bildirimDegistir({ kazaHatirlatma: acik })}
          />
        ) : null}
      </Bolum>

      <Bolum baslik={t('ayar.vakitDuzelt')} alt={t('ayar.vakitDuzeltAlt')}>
        {VAKITLER.map((v) => (
          <View key={v} style={stil.kart}>
            <View style={{ flex: 1 }}>
              <Text style={stil.kartBaslik}>{VAKIT_ADLARI[v]}</Text>
              <Text style={stil.kartAlt}>{saatMetni(girisZamani(vakitler, v))}</Text>
            </View>
            <Sayac
              deger={a.dakikaDuzeltme[v]}
              min={-DUZELTME_SINIRI}
              max={DUZELTME_SINIRI}
              onChange={(n) => duzeltmeDegistir(v, Math.max(-DUZELTME_SINIRI, Math.min(DUZELTME_SINIRI, n)))}
            />
          </View>
        ))}
      </Bolum>

      <Bolum baslik={t('ayar.gorunum')}>
        <Secenekler<TemaTercihi>
          gorunum="cip"
          secenekler={[
            { deger: 'sistem', etiket: t('ayar.temaSistem') },
            { deger: 'acik', etiket: t('ayar.temaAcik') },
            { deger: 'koyu', etiket: t('ayar.temaKoyu') },
          ]}
          deger={tema}
          onChange={(y) => {
            if (temaTercihiYaz(y)) setTema(y);
          }}
        />
        {tema !== temaTercihi ? <Text style={stil.not}>{t('ayar.temaNot')}</Text> : null}
      </Bolum>

      <Bolum baslik={t('ayar.dil')}>
        <Secenekler<DilTercihi>
          gorunum="cip"
          secenekler={[
            { deger: 'sistem', etiket: t('ayar.dilSistem') },
            { deger: 'tr', etiket: DIL_ADLARI.tr },
            { deger: 'de', etiket: DIL_ADLARI.de },
            { deger: 'en', etiket: DIL_ADLARI.en },
          ]}
          deger={dil}
          onChange={(y) => {
            if (dilTercihiYaz(y)) setDil(y);
          }}
        />
        {dil !== dilIlk ? <Text style={stil.not}>{t('ayar.dilNot')}</Text> : null}
      </Bolum>

      <Bolum baslik={t('ayar.yedekleme')}>
        <Text style={stil.not}>{t('ayar.yedekAlAlt')}</Text>
        <Dugme metin={t('ayar.yedekAl')} onPress={yedegiAl} yukleniyor={yedekMesgul} />
        <Dugme tur="metin" metin={t('ayar.geriYukle')} onPress={geriYukle} pasif={yedekMesgul} />
      </Bolum>

      {reklamGizlilik ? (
        <SatirDugme baslik={t('ayar.reklamGizlilik')} sag="›" onPress={gizlilikSecenekleriniAc} />
      ) : null}

      <Bolum baslik={t('ayar.hakkinda')}>
        <Text style={stil.metin}>{t('hakkinda.metin')}</Text>
        <Text style={stil.metin}>{t('hakkinda.vakit')}</Text>
        <SatirDugme baslik={t('ayar.puanla')} sag="›" onPress={magazadaPuanla} />
        <SatirDugme baslik={t('ayar.oner')} sag="›" onPress={arkadasinaOner} />
        <Text style={stil.metin}>{t('hakkinda.gizlilik')}</Text>
        <SatirDugme baslik={t('hakkinda.gizlilikPolitikasi')} sag="›" onPress={() => Linking.openURL(GIZLILIK_ADRESI)} />
        <Text style={stil.metin}>{t('hadis.kaynakNotu')}</Text>
        <Text style={stil.not}>{t('hakkinda.surum', { surum: Constants.expoConfig?.version ?? '' })}</Text>
      </Bolum>
    </Ekran>
  );
}

function Bolum({ baslik, alt, children }: { baslik: string; alt?: string; children: ReactNode }) {
  return (
    <View style={stil.bolum}>
      <Text style={stil.bolumBaslik} accessibilityRole="header">
        {baslik}
      </Text>
      {alt ? <Text style={stil.not}>{alt}</Text> : null}
      {children}
    </View>
  );
}

function SatirDugme(p: { baslik: string; alt?: string; sag?: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={p.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [stil.kart, pressed && { opacity: 0.7 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={stil.kartBaslik}>{p.baslik}</Text>
        {p.alt ? <Text style={stil.kartAlt}>{p.alt}</Text> : null}
      </View>
      {p.sag ? <Text style={stil.sag}>{p.sag}</Text> : null}
    </Pressable>
  );
}


const stil = StyleSheet.create({
  bolum: { gap: 8, marginTop: 10 },
  bolumBaslik: { fontFamily: yaziTipi.kalin, fontSize: 16, color: renk.metin },
  etiket: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.metin, marginTop: 4 },
  not: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin, lineHeight: 18 },
  metin: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.metin, lineHeight: 20 },
  kart: {
    backgroundColor: renk.kart,
    borderRadius: olcu.kartYaricap,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: olcu.dokunmaMin + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  kartBaslik: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.metin },
  kartAlt: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin, marginTop: 2, lineHeight: 17 },
  sag: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.ikincilMetin },
});
