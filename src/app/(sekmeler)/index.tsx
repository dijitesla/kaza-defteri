import { router, useFocusEffect } from 'expo-router';
import { DesenZemin } from '../../bilesenler/DesenZemin';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnahtarSatiri } from '../../bilesenler/AnahtarSatiri';
import { GeriAlCubugu, useGeriAlCubugu } from '../../bilesenler/GeriAlCubugu';
import { CumaKarti } from '../../bilesenler/CumaKarti';
import { DiniGunKarti } from '../../bilesenler/DiniGunKarti';
import { RamazanKarti } from '../../bilesenler/RamazanKarti';
import { GokyuzuKarti } from '../../bilesenler/GokyuzuKarti';
import { GunYayi } from '../../bilesenler/GunYayi';
import { GununKarti } from '../../bilesenler/GununKarti';
import { NamazSonrasiCubugu } from '../../bilesenler/NamazSonrasiCubugu';
import { DINI_GUNLER } from '../../data/diniGunler';
import { gununIcerigi } from '../../logic/gunun';
import { gununTebrigi } from '../../logic/paylasim';
import { bugunkuTesbihat, tesbihatSerisi, type TesbihatGunluk } from '../../logic/tesbihat';
import { usePaylasim } from '../../paylasim/usePaylasim';
import type { Vakit } from '../../types';
import { NamazlarKarti } from '../../bilesenler/NamazlarKarti';
import { Simge } from '../../bilesenler/Simge';
import { depolama } from '../../depolama';
import { puanIsteginiDene } from '../../puan';
import { UyariKarti } from '../../bilesenler/UyariKarti';
import { bildirimIzniVar } from '../../bildirimler';
import { kesinAlarmAyariniAc, kesinAlarmIzniVar } from '../../../modules/kesin-alarm';
import { ayEvresi, gokCismi, gunEvresi } from '../../logic/gokyuzu';
import type { ZikirDurumu } from '../../logic/zikir';
import { teravihDegistir, teravihSayisi, type TeravihDurumu } from '../../logic/teravih';
import { ReklamBandi } from '../../bilesenler/ReklamBandi';
import { enYakinDiniGun, gunFarki, ramazanGunu } from '../../logic/diniGun';
import { cevapsizVakitler, ozelHalVar, yayDurumu, type CevapsizVakit } from '../../logic/gunluk';
import { bitisTarihi, gercekHiz, hedefIlerlemesi } from '../../logic/hedef';
import { donemdeKilinan, orucOzeti, toplam } from '../../logic/islemler';
import { sayiBicimle } from '../../logic/kazaHesap';
import { ayYilMetni, gunAnahtari, gunAyMetni, gunEkle, gunOglesi, cumleIci, saatMetni, uzunTarihMetni } from '../../logic/tarih';
import { girisZamani, gununVakitleri, siradakiVakit, vakitAraliklari } from '../../logic/vakitler';
import { t, VAKIT_ADLARI } from '../../metinler';
import { buyukSayi, olcu, renk, yaziTipi } from '../../tema';
import { VAKITLER } from '../../types';
import { useSimdi } from '../../useSimdi';
import { useVeri } from '../../veri';

function cevapsizMetni(c: CevapsizVakit, bugun: string): string {
  const ad = VAKIT_ADLARI[c.vakit];
  if (c.gun === bugun) return t('bugun.cevapsizBugun', { Vakit: ad });
  if (c.gun === gunEkle(bugun, -1)) return t('bugun.cevapsizDun', { vakit: cumleIci(ad) });
  return t('bugun.cevapsizTarih', { tarih: gunAyMetni(c.gun), vakit: cumleIci(ad) });
}

export default function Bugun() {
  const { veri, vakitCevapla, geriAl, ozelHal, cevapKaldir, ramazanCevapla, kazaKil } = useVeri();
  const simdi = useSimdi();
  const { cubuk, goster, kapat } = useGeriAlCubugu();
  const { konum, dakikaDuzeltme, kurulumZamani } = veri.ayarlar;
  const bugun = gunAnahtari(simdi);

  // Vakit hesapları gün, konum ya da düzeltme değişince yenilenir.
  const araliklar = useMemo(() => {
    const onbellek = new Map<string, ReturnType<typeof vakitAraliklari>>();
    return (gun: string) => {
      let a = onbellek.get(gun);
      if (!a) {
        a = vakitAraliklari(konum, gun, dakikaDuzeltme);
        onbellek.set(gun, a);
      }
      return a;
    };
  }, [konum, dakikaDuzeltme]);
  const vakitler = useMemo(() => gununVakitleri(konum, bugun, dakikaDuzeltme), [konum, bugun, dakikaDuzeltme]);
  const yarinVakitleri = useMemo(
    () => gununVakitleri(konum, gunEkle(bugun, 1), dakikaDuzeltme),
    [konum, bugun, dakikaDuzeltme],
  );
  const dunVakitleri = useMemo(
    () => gununVakitleri(konum, gunEkle(bugun, -1), dakikaDuzeltme),
    [konum, bugun, dakikaDuzeltme],
  );
  const cisim = gokCismi(simdi, vakitler, yarinVakitleri, dunVakitleri);

  const { paylas, hazirlaniyor, katman } = usePaylasim();
  const gunun = useMemo(() => gununIcerigi(gunOglesi(bugun)), [bugun]);
  const tebrik = gununTebrigi(DINI_GUNLER, bugun, simdi.getDay() === 5);

  // Bugünün bir vaktine "Kıldım" denince birkaç saniye "Tesbihat yap" önerisi.
  const [teklif, setTeklif] = useState<Vakit | null>(null);
  const teklifZamani = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tesbihatOner = (gun: string, v: Vakit) => {
    if (!veri.ayarlar.tesbihatOner || gun !== bugun) return;
    if (teklifZamani.current) clearTimeout(teklifZamani.current);
    kapat();
    setTeklif(v);
    teklifZamani.current = setTimeout(() => setTeklif(null), 8000);
  };
  useEffect(() => () => {
    if (teklifZamani.current) clearTimeout(teklifZamani.current);
  }, []);

  const [tesbihat, setTesbihat] = useState<TesbihatGunluk>({});
  const [zikir, setZikir] = useState<ZikirDurumu | null>(null);
  const [teravih, setTeravih] = useState<TeravihDurumu>([]);
  useFocusEffect(
    useCallback(() => {
      depolama.zikirOku().then(setZikir).catch(() => {});
      depolama.tesbihatOku().then(setTesbihat).catch(() => {});
      depolama.teravihOku().then(setTeravih).catch(() => {});
    }, []),
  );

  // Android 12+: kesin alarm izni kapalıysa bildirimler gecikir; ana ekranda uyarılır.
  const [alarmUyarisi, setAlarmUyarisi] = useState(false);
  const alarmiDenetle = useCallback(() => {
    if (kesinAlarmIzniVar()) return setAlarmUyarisi(false);
    bildirimIzniVar()
      .then(setAlarmUyarisi)
      .catch(() => {});
  }, []);
  useFocusEffect(alarmiDenetle);
  useEffect(() => {
    const abonelik = AppState.addEventListener('change', (d) => d === 'active' && alarmiDenetle());
    return () => abonelik.remove();
  }, [alarmiDenetle]);

  // Puan penceresi ana ekrana dönüldükten kısa süre sonra, oturumda en fazla bir kez denenir.
  const puanDenendi = useRef(false);
  const veriRef = useRef(veri);
  veriRef.current = veri;
  useFocusEffect(
    useCallback(() => {
      if (puanDenendi.current) return;
      const zamanlayici = setTimeout(() => {
        puanDenendi.current = true;
        puanIsteginiDene(veriRef.current);
      }, 3000);
      return () => clearTimeout(zamanlayici);
    }, []),
  );

  const siradaki = siradakiVakit(konum, bugun, simdi, dakikaDuzeltme);
  const bugunAraliklar = araliklar(bugun);
  const yay = VAKITLER.map((v) => ({
    vakit: v,
    ad: VAKIT_ADLARI[v],
    saat: saatMetni(girisZamani(vakitler, v)),
    durum: yayDurumu(veri.gunluk, bugun, v, bugunAraliklar[v], simdi, siradaki.gun === bugun && siradaki.vakit === v),
  }));

  const cevapsizlar = cevapsizVakitler(
    veri.gunluk,
    bugun,
    simdi,
    araliklar,
    kurulumZamani ? new Date(kurulumZamani) : null,
  );
  const ilkCevapsiz = cevapsizlar[0];
  const kalanKaza = toplam(veri.kaza.kalan);
  const hedef = veri.ayarlar.gunlukHedef;
  const gunBasi = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  const yarin = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1);
  const ilerleme = hedefIlerlemesi(donemdeKilinan(veri.islemler, gunBasi, yarin), hedef);
  const bitis = bitisTarihi(kalanKaza, hedef, simdi);
  const hiz = gercekHiz(veri.islemler, kalanKaza, simdi, kurulumZamani);
  const oruc = orucOzeti(veri.kaza);
  const ozelHalAcik = veri.ayarlar.ozelGun.acik;
  const ramazan = ramazanGunu(bugun);
  const diniGun = enYakinDiniGun(bugun);
  const diniGunFark = diniGun ? gunFarki(bugun, diniGun.tarih) : Infinity;

  const cevapla = (c: CevapsizVakit, cevap: 'kilindi' | 'kilinamadi' | 'muaf') => {
    const id = vakitCevapla(c.gun, c.vakit, cevap);
    if (cevap === 'kilinamadi') goster(t('bugun.kilamadimKayit', { Vakit: VAKIT_ADLARI[c.vakit] }), id);
    else kapat();
    if (cevap === 'kilindi') tesbihatOner(c.gun, c.vakit);
  };

  return (
    <SafeAreaView style={stil.kap} edges={['top', 'left', 'right']}>
      <DesenZemin />
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={stil.icerik}>
          <View>
            <Text style={stil.konum}>{konum.ad}</Text>
            <Text style={stil.tarih} accessibilityRole="header">
              {uzunTarihMetni(simdi)}
            </Text>
          </View>

          {alarmUyarisi ? (
            <UyariKarti
              metin={t('ayar.kesinAlarm')}
              dugme={t('ayar.kesinAlarmDugme')}
              onPress={() => {
                if (!kesinAlarmAyariniAc()) Linking.openSettings();
              }}
            />
          ) : null}

          <GokyuzuKarti bugun={vakitler} yarin={yarinVakitleri} />

          {ramazan ? (
            <RamazanKarti
              gun={ramazan.gun}
              toplam={ramazan.toplam}
              bas={ramazan.bas}
              bugun={bugun}
              kayit={veri.ramazan}
              onCevap={(c) => {
                const id = ramazanCevapla(bugun, c);
                if (id) goster(t('ramazan.tutulamadi'), id);
              }}
              teravihBugun={teravih.includes(bugun)}
              teravihSayi={teravihSayisi(teravih, ramazan.bas, gunEkle(ramazan.bas, ramazan.toplam - 1))}
              onTeravih={() => {
                const yeni = teravihDegistir(teravih, bugun);
                setTeravih(yeni);
                depolama.teravihYaz(yeni).catch(() => {});
              }}
            />
          ) : null}

          {diniGun && diniGunFark <= 7 ? <DiniGunKarti gun={diniGun} fark={diniGunFark} /> : null}

          {simdi.getDay() === 5 ? <CumaKarti ogle={vakitler.ogle} simdi={simdi} /> : null}

          {tebrik ? (
            <Pressable
              onPress={() => paylas({ tur: 'tebrik', tebrik })}
              disabled={hazirlaniyor}
              accessibilityRole="button"
              style={({ pressed }) => [stil.tebrik, (pressed || hazirlaniyor) && { opacity: 0.7 }]}
            >
              <Simge ad="hilal" renk={renk.altin} boyut={20} />
              <Text style={stil.tebrikMetin}>{t('tebrik.dugme')}</Text>
              <Simge ad="ok" renk={renk.altin} boyut={18} />
            </Pressable>
          ) : null}

          <View style={stil.gunKart}>
            <GunYayi vakitler={yay} cisim={cisim} ayEvre={ayEvresi(simdi)} gece={gunEvresi(simdi, vakitler) === 'gece'} gomulu />
            <View style={stil.ayrac} />
            <NamazlarKarti
              gomulu
            satirlar={yay}
            onKildim={(v) => {
              vakitCevapla(bugun, v, 'kilindi');
              tesbihatOner(bugun, v);
            }}
            onKaldir={(v) => cevapKaldir(bugun, v)}
            />
          </View>

          {ilkCevapsiz ? (
            <View style={stil.bant}>
              <Text style={stil.bantMetin}>{cevapsizMetni(ilkCevapsiz, bugun)}</Text>
              <View style={stil.bantDugmeler}>
                <BantDugmesi metin={t('bugun.kildim')} birincil onPress={() => cevapla(ilkCevapsiz, 'kilindi')} />
                <BantDugmesi metin={t('bugun.kilamadim')} onPress={() => cevapla(ilkCevapsiz, 'kilinamadi')} />
              </View>
              {ozelHalAcik ? (
                <Pressable onPress={() => cevapla(ilkCevapsiz, 'muaf')} accessibilityRole="button" hitSlop={8}>
                  <Text style={stil.bantMuaf}>{t('bugun.ozelHalDugme')}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={stil.kazaGrup}>
            <View style={stil.kaza}>
              <View style={{ flex: 1 }}>
                <Text style={stil.kazaUst}>{t('bugun.kalanKaza')}</Text>
                <Text style={[buyukSayi, stil.kazaSayi]}>{sayiBicimle(kalanKaza)}</Text>
                {hedef > 0 && kalanKaza > 0 ? (
                  <View style={stil.hedef}>
                    <View style={stil.hedefCubuk}>
                      <View
                        style={[
                          stil.hedefDolu,
                          { width: `${Math.min(100, (ilerleme.kilinan / hedef) * 100)}%` },
                          ilerleme.tamam && { backgroundColor: renk.onay },
                        ]}
                      />
                    </View>
                    <Text style={[stil.hedefMetin, ilerleme.tamam && { color: renk.onay }]}>
                      {ilerleme.tamam ? t('bugun.hedefTamam') : t('bugun.hedefIlerleme', { n: ilerleme.kilinan, hedef })}
                    </Text>
                    {bitis ? <Text style={stil.bitis}>{t('bugun.bitisTahmini', { n: hedef, tarih: ayYilMetni(bitis) })}</Text> : null}
                  </View>
                ) : null}
                {hiz && kalanKaza > 0 ? (
                  <Text style={[stil.bitis, { marginTop: hedef > 0 ? 0 : 4 }]}>
                    {t('bugun.bitisGercek', { g: hiz.gunSayisi, tarih: ayYilMetni(hiz.tarih) })}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => router.push('/kaza-kil')}
                accessibilityRole="button"
                style={({ pressed }) => [stil.kazaDugme, pressed && { opacity: 0.8 }]}
              >
                <Text style={stil.kazaDugmeMetin}>{t('bugun.kazaKil')}</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => router.push('/kaza-orucu')}
              accessibilityRole="button"
              style={({ pressed }) => [stil.oruc, pressed && { opacity: 0.85 }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={stil.kazaUst}>{t('oruc.baslik')}</Text>
                {oruc.ilkBorc > 0 ? (
                  <Text style={[buyukSayi, stil.orucSayi]}>{t('oruc.gun', { n: sayiBicimle(oruc.kalan) })}</Text>
                ) : (
                  <Text style={stil.orucEkle}>{t('oruc.ekle')}</Text>
                )}
              </View>
              <Simge ad="ok" renk={renk.ikincilMetin} boyut={20} />
            </Pressable>
          </View>

          {ozelHalAcik ? (
            <AnahtarSatiri
              baslik={t('bugun.ozelHal')}
              alt={t('bugun.ozelHalAlt')}
              deger={ozelHalVar(veri.gunluk, bugun)}
              onChange={(acik) => ozelHal(bugun, acik)}
            />
          ) : null}

          <GununKarti icerik={gunun} onPaylas={() => paylas({ tur: 'gunun', icerik: gunun })} paylasiliyor={hazirlaniyor} />


          <View style={stil.kutular}>
            <Pressable
              onPress={() => router.push('/zikirmatik')}
              accessibilityRole="button"
              style={({ pressed }) => [stil.zikir, pressed && { opacity: 0.85 }]}
            >
              <View style={stil.zikirSimge}>
                <Simge ad="tespih" renk={renk.altin} boyut={26} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={stil.zikirBaslik}>{t('zikir.baslik')}</Text>
                {tesbihatSerisi(tesbihat, bugun) > 1 ? (
                  <Text style={stil.zikirAlt}>{t('tesbihat.seri', { n: tesbihatSerisi(tesbihat, bugun) })}</Text>
                ) : bugunkuTesbihat(tesbihat, bugun) > 0 ? (
                  <Text style={stil.zikirAlt}>{t('tesbihat.bugun', { n: bugunkuTesbihat(tesbihat, bugun) })}</Text>
                ) : zikir && zikir.tur > 0 ? (
                  <Text style={stil.zikirAlt}>{t('zikir.tur', { n: zikir.tur })}</Text>
                ) : null}
              </View>
              <Text style={[buyukSayi, stil.zikirSayi]}>
                {zikir ? zikir.sayi : 0}
                {zikir?.hedef ? <Text style={stil.zikirHedef}> / {zikir.hedef}</Text> : null}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/kible')}
              accessibilityRole="button"
              style={({ pressed }) => [stil.kible, pressed && { opacity: 0.85 }]}
            >
              <View style={stil.kibleSimge}>
                <Simge ad="pusula" renk={renk.metin} boyut={24} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={stil.kibleBaslik}>{t('kible.baslik')}</Text>
                <Text style={stil.kibleAlt}>{t('kible.kartAlt')}</Text>
              </View>
            </Pressable>
          </View>
        </ScrollView>
        {teklif && !cubuk ? (
          <View style={stil.cubukKap}>
            <NamazSonrasiCubugu
              metin={t('tesbihat.oneri', { Vakit: VAKIT_ADLARI[teklif] })}
              dugmeler={[
                {
                  metin: t('tesbihat.oneriDugme'),
                  onPress: () => {
                    setTeklif(null);
                    router.push({ pathname: '/zikirmatik', params: { mod: 'tesbihat' } });
                  },
                },
                ...(veri.kaza.kalan[teklif] > 0
                  ? [
                      {
                        metin: t('tesbihat.kazaDugme', { Vakit: VAKIT_ADLARI[teklif] }),
                        onPress: () => {
                          const v = teklif;
                          setTeklif(null);
                          const id = kazaKil(v);
                          if (id) goster(t('kaza.kaydedildi', { Vakit: VAKIT_ADLARI[v] }), id);
                        },
                      },
                    ]
                  : []),
              ]}
            />
          </View>
        ) : null}
        {cubuk ? (
          <View style={stil.cubukKap}>
            <GeriAlCubugu
              metin={cubuk.metin}
              onGeriAl={
                cubuk.islemId
                  ? () => {
                      geriAl(cubuk.islemId!);
                      kapat();
                    }
                  : undefined
              }
            />
          </View>
        ) : null}
      </View>
      {katman}
      <ReklamBandi />
    </SafeAreaView>
  );
}

function BantDugmesi(p: { metin: string; birincil?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={p.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [stil.bantDugme, p.birincil && stil.bantBirincil, pressed && { opacity: 0.8 }]}
    >
      <Text style={[stil.bantDugmeMetin, p.birincil && { color: renk.beyaz }]}>{p.metin}</Text>
    </Pressable>
  );
}

const stil = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: olcu.ekranBosluk, gap: 12, paddingBottom: 90 },
  konum: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.ikincilMetin },
  tarih: { fontFamily: yaziTipi.baslik, fontSize: 24, color: renk.metin },
  bant: { backgroundColor: renk.uyariZemin, borderRadius: olcu.kartYaricap, padding: 12, gap: 10 },
  bantMetin: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.uyariMetin },
  bantDugmeler: { flexDirection: 'row', gap: 8 },
  bantDugme: {
    flex: 1,
    minHeight: olcu.dokunmaMin,
    borderRadius: olcu.dugmeYaricap,
    backgroundColor: renk.kart,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bantBirincil: { backgroundColor: renk.gece },
  bantDugmeMetin: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.metin },
  gunKart: { backgroundColor: renk.kart, borderRadius: olcu.kartYaricap + 2, overflow: 'hidden' },
  ayrac: { height: 1, backgroundColor: renk.zemin, marginHorizontal: 14 },
  kazaGrup: { backgroundColor: renk.kart, borderRadius: olcu.kartYaricap, overflow: 'hidden' },
  kutular: { flexDirection: 'row', gap: 12 },
  kaza: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  kazaUst: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.ikincilMetin },
  kazaSayi: { fontSize: 28, lineHeight: 36 },
  hedef: { marginTop: 6, gap: 4 },
  hedefCubuk: { height: 6, borderRadius: 3, backgroundColor: renk.zemin, overflow: 'hidden' },
  hedefDolu: { height: 6, borderRadius: 3, backgroundColor: renk.altin },
  hedefMetin: { fontFamily: yaziTipi.kalin, fontSize: 12, color: renk.metin },
  bitis: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
  bantMuaf: { fontFamily: yaziTipi.kalin, fontSize: 13, color: renk.muaf, textAlign: 'center', textDecorationLine: 'underline' },
  oruc: {
    borderTopWidth: 1,
    borderTopColor: renk.zemin,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orucSayi: { fontSize: 22, lineHeight: 30 },
  orucEkle: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.metin, marginTop: 2 },
  kazaDugme: {
    backgroundColor: renk.altin,
    borderRadius: olcu.dugmeYaricap,
    minHeight: olcu.dokunmaMin,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  kazaDugmeMetin: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.altinUstu },
  zikir: {
    flex: 1,
    backgroundColor: renk.gece,
    borderRadius: olcu.kartYaricap,
    padding: 14,
    gap: 10,
  },
  zikirSimge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: renk.altinZemin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zikirBaslik: { fontFamily: yaziTipi.kalin, fontSize: 16, color: renk.beyaz },
  zikirAlt: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.koyuUstuSoluk },
  zikirSayi: { fontSize: 26, lineHeight: 32, color: renk.beyaz },
  zikirHedef: { fontFamily: yaziTipi.normal, fontSize: 14, color: renk.koyuUstuSoluk },
  kible: {
    flex: 1,
    backgroundColor: renk.kart,
    borderRadius: olcu.kartYaricap,
    padding: 14,
    gap: 10,
  },
  kibleSimge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: renk.altinZemin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kibleBaslik: { fontFamily: yaziTipi.kalin, fontSize: 16, color: renk.metin },
  kibleAlt: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin },
  tebrik: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: renk.gece,
    borderRadius: olcu.kartYaricap,
    paddingHorizontal: 16,
    minHeight: olcu.dokunmaMin + 6,
  },
  tebrikMetin: { flex: 1, fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.beyaz },
  cubukKap: { position: 'absolute', left: olcu.ekranBosluk, right: olcu.ekranBosluk, bottom: 12 },
});
