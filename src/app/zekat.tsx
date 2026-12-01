import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Alan } from '../bilesenler/Alan';
import { AltEkran } from '../bilesenler/AltEkran';
import { Sayac } from '../bilesenler/HesapFormu';
import { Secenekler } from '../bilesenler/Secenekler';
import { fitreHesapla, NISAP_ALTIN_GRAM, paraMetni, tutarOku, zekatHesapla } from '../logic/zekat';
import { t, type MetinAnahtari } from '../metinler';
import { buyukSayi, olcu, renk, yaziTipi } from '../tema';

type Bolum = 'fitre' | 'zekat';
const KISI_EN_FAZLA = 30;

/** Fitre ve zekât hesabı. Girilen tutarlar kaydedilmez. */
export default function Zekat() {
  const p = useLocalSearchParams<{ bolum?: string }>();
  const [bolum, setBolum] = useState<Bolum>(p.bolum === 'fitre' ? 'fitre' : 'zekat');

  return (
    <AltEkran baslik={t('zekat.baslik')}>
      <Secenekler<Bolum>
        secenekler={[
          { deger: 'zekat', etiket: t('zekat.zekat') },
          { deger: 'fitre', etiket: t('zekat.fitre') },
        ]}
        deger={bolum}
        onChange={setBolum}
      />
      {bolum === 'fitre' ? <Fitre /> : <ZekatFormu />}
      <Text style={stil.not}>{t('zekat.uyari')}</Text>
    </AltEkran>
  );
}

function Fitre() {
  const [kisi, setKisi] = useState(1);
  const [tutar, setTutar] = useState('');
  const s = fitreHesapla(kisi, tutarOku(tutar));
  return (
    <>
      <Text style={stil.aciklama}>{t('zekat.fitreAciklama')}</Text>
      <Alan etiket={t('zekat.kisi')}>
        <Sayac deger={kisi} onChange={(n) => setKisi(Math.min(KISI_EN_FAZLA, Math.max(1, n)))} min={1} max={KISI_EN_FAZLA} />
      </Alan>
      <TutarAlani etiket="zekat.kisiBasi" alt="zekat.kisiBasiAlt" deger={tutar} onChange={setTutar} />
      {s.kisiBasi > 0 ? (
        <Formul
          sonuc={`${paraMetni(s.toplam)} ₺`}
          satirlar={[t('zekat.fitreFormul', { kisi: s.kisi, tutar: paraMetni(s.kisiBasi), toplam: paraMetni(s.toplam) })]}
        />
      ) : null}
    </>
  );
}

function ZekatFormu() {
  const [d, setD] = useState({ nakit: '', altinGram: '', altinGramFiyat: '', doviz: '', ticariMal: '', alacak: '', borc: '', nisapGram: '' });
  const alan = (k: keyof typeof d) => (v: string) => setD((x) => ({ ...x, [k]: v }));
  const s = zekatHesapla({
    nakit: tutarOku(d.nakit),
    altinGram: tutarOku(d.altinGram),
    altinGramFiyat: tutarOku(d.altinGramFiyat),
    doviz: tutarOku(d.doviz),
    ticariMal: tutarOku(d.ticariMal),
    alacak: tutarOku(d.alacak),
    borc: tutarOku(d.borc),
    nisapGram: tutarOku(d.nisapGram),
  });
  const herhangi = Object.entries(d).some(([k, v]) => k !== 'altinGramFiyat' && k !== 'nisapGram' && tutarOku(v) > 0);

  return (
    <>
      <Text style={stil.aciklama}>{t('zekat.zekatAciklama')}</Text>
      <TutarAlani etiket="zekat.altinFiyat" alt="zekat.altinFiyatAlt" deger={d.altinGramFiyat} onChange={alan('altinGramFiyat')} />
      <TutarAlani etiket="zekat.nakit" deger={d.nakit} onChange={alan('nakit')} />
      <TutarAlani etiket="zekat.altinGram" birim="g" deger={d.altinGram} onChange={alan('altinGram')} />
      <TutarAlani etiket="zekat.doviz" alt="zekat.dovizAlt" deger={d.doviz} onChange={alan('doviz')} />
      <TutarAlani etiket="zekat.ticariMal" deger={d.ticariMal} onChange={alan('ticariMal')} />
      <TutarAlani etiket="zekat.alacak" alt="zekat.alacakAlt" deger={d.alacak} onChange={alan('alacak')} />
      <TutarAlani etiket="zekat.borc" deger={d.borc} onChange={alan('borc')} />
      <TutarAlani
        etiket="zekat.nisapGram"
        alt="zekat.nisapGramAlt"
        birim="g"
        yerTutucu={paraMetni(NISAP_ALTIN_GRAM)}
        deger={d.nisapGram}
        onChange={alan('nisapGram')}
      />

      {!herhangi ? null : s.eksik ? (
        <Text style={stil.hata}>{t('zekat.fiyatGir')}</Text>
      ) : (
        <Formul
          sonuc={s.yukumlu ? `${paraMetni(s.zekat)} ₺` : t('zekat.nisapAlti')}
          satirlar={[
            t('zekat.formulVarlik', { varlik: paraMetni(s.varlik), borc: paraMetni(tutarOku(d.borc)), net: paraMetni(s.net) }),
            t('zekat.formulNisap', {
              gram: paraMetni(s.nisapGram),
              fiyat: paraMetni(tutarOku(d.altinGramFiyat)),
              nisap: paraMetni(s.nisapTutari),
            }),
            s.yukumlu
              ? t('zekat.formulZekat', { net: paraMetni(s.net), zekat: paraMetni(s.zekat) })
              : t('zekat.formulNisapAlti'),
          ]}
        />
      )}
      <Text style={stil.not}>{t('zekat.havl')}</Text>
    </>
  );
}

function TutarAlani(p: {
  etiket: MetinAnahtari;
  alt?: MetinAnahtari;
  birim?: string;
  yerTutucu?: string;
  deger: string;
  onChange: (s: string) => void;
}) {
  return (
    <Alan etiket={t(p.etiket)}>
      <View style={stil.girdiSatir}>
        <TextInput
          value={p.deger}
          onChangeText={p.onChange}
          keyboardType="decimal-pad"
          placeholder={p.yerTutucu ?? '0'}
          placeholderTextColor={renk.pasifSimge}
          style={stil.girdi}
          accessibilityLabel={t(p.etiket)}
          maxLength={16}
        />
        <Text style={stil.birim}>{p.birim ?? '₺'}</Text>
      </View>
      {p.alt ? <Text style={stil.alt}>{t(p.alt)}</Text> : null}
    </Alan>
  );
}

function Formul({ sonuc, satirlar }: { sonuc: string; satirlar: string[] }) {
  return (
    <View style={stil.formul} accessibilityLiveRegion="polite">
      <Text style={stil.formulMetin}>{t('zekat.sonuc')}</Text>
      <Text style={stil.formulSonuc}>{sonuc}</Text>
      {satirlar.map((s) => (
        <Text key={s} style={stil.formulMetin}>
          {s}
        </Text>
      ))}
    </View>
  );
}

const stil = StyleSheet.create({
  aciklama: { fontFamily: yaziTipi.normal, fontSize: 14, color: renk.metin, lineHeight: 21 },
  not: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin, lineHeight: 18 },
  hata: { fontFamily: yaziTipi.kalin, fontSize: 13, color: renk.kilinamadi },
  alt: { fontFamily: yaziTipi.normal, fontSize: 12, color: renk.ikincilMetin, lineHeight: 17, marginTop: 2 },
  girdiSatir: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  girdi: {
    flex: 1,
    minWidth: 0,
    width: 0,
    fontFamily: yaziTipi.kalin,
    fontSize: 17,
    color: renk.metin,
    paddingVertical: 6,
    fontVariant: ['tabular-nums'],
  },
  birim: { fontFamily: yaziTipi.kalin, fontSize: 15, color: renk.ikincilMetin },
  formul: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: renk.formulCizgi,
    borderRadius: olcu.kartYaricap,
    backgroundColor: renk.formulZemin,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  formulMetin: { fontFamily: yaziTipi.normal, fontSize: 13, color: renk.formulMetin, lineHeight: 19 },
  formulSonuc: { ...buyukSayi, fontSize: 24 },
});
