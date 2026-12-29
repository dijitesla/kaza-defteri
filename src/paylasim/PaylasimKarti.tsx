// Paylaşım kartı: 1080×1350 görsel (Instagram/WhatsApp). Yalnızca react-native-svg ile çizilir.
import { forwardRef } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Mask, Path, RadialGradient, Rect, Stop, Text } from 'react-native-svg';
import { CAMI, UZAK } from '../bilesenler/CamiSilueti';
import type { GununIcerigi } from '../logic/gunun';
import { satirlaraBol, type Tebrik } from '../logic/paylasim';
import { t, type MetinAnahtari } from '../metinler';
import { yaziTipi } from '../tema';

export const KART_GENISLIK = 1080;
export const KART_YUKSEKLIK = 1350;

export type Kart =
  | { tur: 'gunun'; icerik: GununIcerigi }
  | { tur: 'tebrik'; tebrik: Tebrik }
  | { tur: 'ilerleme'; ay: string; n: number }
  | { tur: 'hafta'; vakit: number; kaza: number };

// Kart her zaman koyu ve altın renkte (telefon temasından bağımsız).
const GECE = '#1C2541';
const GECE2 = '#0E1326';
const ALTIN = '#D4A853';
const BEYAZ = '#FFFFFF';
const SOLUK = '#C9CFE0';
const KENAR = 90;

const ETIKET: Record<GununIcerigi['tur'], MetinAnahtari> = {
  ayet: 'gunun.ayet',
  hadis: 'gunun.hadis',
  dua: 'gunun.dua',
  esma: 'gunun.esma',
};

/** Metnin uzunluğuna göre yazı boyutu ve satır genişliği (karakter). */
function govdeOlcusu(uzunluk: number): { boyut: number; karakter: number } {
  if (uzunluk <= 140) return { boyut: 58, karakter: 26 };
  if (uzunluk <= 300) return { boyut: 46, karakter: 33 };
  return { boyut: 38, karakter: 40 };
}

function Satirlar(p: { satirlar: string[]; y: number; boyut: number; renk: string; font: string; ortala?: boolean; ara?: number }) {
  const ara = p.ara ?? 1.42;
  return (
    <>
      {p.satirlar.map((s, i) => (
        <Text
          key={i}
          x={p.ortala ? KART_GENISLIK / 2 : KENAR}
          y={p.y + i * p.boyut * ara}
          fontSize={p.boyut}
          fontFamily={p.font}
          fill={p.renk}
          textAnchor={p.ortala ? 'middle' : 'start'}
        >
          {s}
        </Text>
      ))}
    </>
  );
}

function Imza() {
  const y = KART_YUKSEKLIK - 120;
  return (
    <G>
      <Rect x={KENAR} y={y - 60} width={KART_GENISLIK - 2 * KENAR} height={2} fill={ALTIN} opacity={0.35} />
      <G transform={`translate(${KENAR} ${y - 18})`}>
        <Rect width={84} height={84} rx={20} fill={GECE} stroke={ALTIN} strokeOpacity={0.5} strokeWidth={2} />
        <G transform="translate(40 44) scale(0.3)">
          <Circle cx={0} cy={0} r={92} fill={ALTIN} mask="url(#hilal)" />
          <Path d="M78 -66 l8 22 23 1 -18 14 7 22 -20 -13 -19 13 7 -22 -18 -14 23 -1 Z" fill={ALTIN} />
        </G>
      </G>
      <Text x={KENAR + 108} y={y + 22} fontSize={44} fontFamily={yaziTipi.baslik} fill={BEYAZ}>
        {t('paylasim.imza')}
      </Text>
      <Text x={KENAR + 108} y={y + 62} fontSize={26} fontFamily={yaziTipi.normal} fill={SOLUK}>
        {t('paylasim.imzaAlt')}
      </Text>
    </G>
  );
}

function Zemin() {
  return (
    <>
      <Defs>
        <LinearGradient id="zemin" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={GECE} />
          <Stop offset="1" stopColor={GECE2} />
        </LinearGradient>
        <Mask id="hilal">
          <Rect x={-200} y={-200} width={400} height={400} fill="#FFFFFF" />
          <Circle cx={36} cy={-24} r={80} fill="#000000" />
        </Mask>
        <RadialGradient id="isik" cx="50%" cy="0%" r="70%">
          <Stop offset="0" stopColor={ALTIN} stopOpacity={0.28} />
          <Stop offset="1" stopColor={ALTIN} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={KART_GENISLIK} height={KART_YUKSEKLIK} fill="url(#zemin)" />
      <Rect width={KART_GENISLIK} height={KART_YUKSEKLIK * 0.6} fill="url(#isik)" />
    </>
  );
}

function GununCizimi({ c }: { c: GununIcerigi }) {
  let y = 190;
  const parcalar = [];
  parcalar.push(
    <Text key="e" x={KENAR} y={y} fontSize={34} fontFamily={yaziTipi.kalin} fill={ALTIN} letterSpacing={4}>
      {t(ETIKET[c.tur]).toLocaleUpperCase('tr-TR')}
    </Text>,
  );
  y += 40;
  if (c.tur === 'esma' && c.arapca) {
    parcalar.push(
      <Text key="a" x={KART_GENISLIK / 2} y={y + 190} fontSize={150} fill={ALTIN} textAnchor="middle">
        {c.arapca}
      </Text>,
    );
    y += 270;
  }
  if (c.baslik) {
    const bs = satirlaraBol(c.baslik, 22, 2);
    y += 90;
    parcalar.push(<Satirlar key="b" satirlar={bs} y={y} boyut={68} renk={BEYAZ} font={yaziTipi.baslik} ara={1.2} />);
    y += (bs.length - 1) * 82 + 40;
  }
  const o = govdeOlcusu(c.metin.length);
  const bosYer = KART_YUKSEKLIK - 330 - (y + 60);
  const enFazla = Math.max(3, Math.floor(bosYer / (o.boyut * 1.42)));
  const govde = satirlaraBol(c.metin, o.karakter, enFazla);
  y += 60 + o.boyut;
  parcalar.push(<Satirlar key="g" satirlar={govde} y={y} boyut={o.boyut} renk={c.baslik ? SOLUK : BEYAZ} font={yaziTipi.normal} />);
  y += (govde.length - 1) * o.boyut * 1.42 + 70;
  parcalar.push(
    <Text key="k" x={KENAR} y={y} fontSize={32} fontFamily={yaziTipi.kalin} fill={ALTIN}>
      {c.kaynak}
    </Text>,
  );
  return <>{parcalar}</>;
}

function TebrikCizimi({ tb }: { tb: Tebrik }) {
  const satirlar = satirlaraBol(tb.baslik, 16, 4);
  const boyut = 96;
  const ust = 470 - ((satirlar.length - 1) * boyut * 1.2) / 2;
  return (
    <>
      {/* hilal ve yıldız */}
      <G transform="translate(540 250)">
        <Circle cx={0} cy={0} r={92} fill={ALTIN} mask="url(#hilal)" />
        <Path d="M78 -66 l8 22 23 1 -18 14 7 22 -20 -13 -19 13 7 -22 -18 -14 23 -1 Z" fill={ALTIN} />
      </G>
      <Satirlar satirlar={satirlar} y={ust + 120} boyut={boyut} renk={BEYAZ} font={yaziTipi.baslik} ortala ara={1.2} />
      <Text x={540} y={ust + 120 + satirlar.length * boyut * 1.2 + 40} fontSize={42} fontFamily={yaziTipi.normal} fill={ALTIN} textAnchor="middle">
        {tb.alt}
      </Text>
      <G transform={`translate(0 ${KART_YUKSEKLIK - 400}) scale(3)`} opacity={0.5}>
        <Path d={UZAK} fill="#2B3866" />
        <Path d={CAMI} fill="#26325C" />
      </G>
    </>
  );
}

function IlerlemeCizimi({ ay, n }: { ay: string; n: number }) {
  const baslik = satirlaraBol(t('paylasim.ilerleme', { ay, n }), 20, 3);
  return (
    <>
      <Text x={540} y={500} fontSize={260} fontFamily={yaziTipi.baslik} fill={ALTIN} textAnchor="middle">
        {String(n)}
      </Text>
      <Satirlar satirlar={baslik} y={660} boyut={70} renk={BEYAZ} font={yaziTipi.baslik} ortala ara={1.25} />
      <Text x={540} y={660 + baslik.length * 88 + 50} fontSize={38} fontFamily={yaziTipi.normal} fill={SOLUK} textAnchor="middle">
        {t('paylasim.ilerlemeAlt')}
      </Text>
    </>
  );
}

function HaftaCizimi({ vakit, kaza }: { vakit: number; kaza: number }) {
  const metin = kaza > 0 ? t('paylasim.haftaKazali', { vakit, kaza }) : t('paylasim.hafta', { vakit });
  const baslik = satirlaraBol(metin, 20, 4);
  return (
    <>
      <Text x={540} y={500} fontSize={260} fontFamily={yaziTipi.baslik} fill={ALTIN} textAnchor="middle">
        {String(vakit)}
      </Text>
      <Satirlar satirlar={baslik} y={660} boyut={70} renk={BEYAZ} font={yaziTipi.baslik} ortala ara={1.25} />
      <Text x={540} y={660 + baslik.length * 88 + 50} fontSize={38} fontFamily={yaziTipi.normal} fill={SOLUK} textAnchor="middle">
        {t('paylasim.ilerlemeAlt')}
      </Text>
    </>
  );
}

/** Ekranda gösterilmeyen çizim; ref ile toDataURL çağrılır. */
export const PaylasimCizimi = forwardRef<Svg, { kart: Kart; genislik: number }>(function PaylasimCizimi({ kart, genislik }, ref) {
  return (
    <Svg ref={ref} width={genislik} height={(genislik * KART_YUKSEKLIK) / KART_GENISLIK} viewBox={`0 0 ${KART_GENISLIK} ${KART_YUKSEKLIK}`}>
      <Zemin />
      {kart.tur === 'gunun' ? <GununCizimi c={kart.icerik} /> : null}
      {kart.tur === 'tebrik' ? <TebrikCizimi tb={kart.tebrik} /> : null}
      {kart.tur === 'ilerleme' ? <IlerlemeCizimi ay={kart.ay} n={kart.n} /> : null}
      {kart.tur === 'hafta' ? <HaftaCizimi vakit={kart.vakit} kaza={kart.kaza} /> : null}
      <Imza />
    </Svg>
  );
});
