// Ramazan günlüğü: her gün için oruç, teravih ve okunan sayfa; Ramazan'da bir hatim (mukabele) planı.
import type { RamazanDurumu } from '../types';
import { MUSHAF_SAYFA, okunanSayfa, type HatimDurumu } from './hatim';
import { gunEkle } from './tarih';
import type { TeravihDurumu } from './teravih';

export interface RamazanBilgisi {
  gun: number; // bugün kaçıncı gün (1..toplam)
  toplam: number;
  bas: string; // 'YYYY-MM-DD'
}

export interface GunlukSatiri {
  tarih: string;
  no: number;
  oruc: 'tuttu' | 'tutamadi' | null;
  teravih: boolean;
  sayfa: number;
  gelecek: boolean;
}

export function ramazanGunlugu(
  r: RamazanBilgisi,
  bugun: string,
  oruc: RamazanDurumu,
  teravih: TeravihDurumu,
  hatim: HatimDurumu,
): GunlukSatiri[] {
  return Array.from({ length: r.toplam }, (_, i) => {
    const tarih = gunEkle(r.bas, i);
    return {
      tarih,
      no: i + 1,
      oruc: oruc[tarih] ?? null,
      teravih: teravih.includes(tarih),
      sayfa: hatim.gunluk[tarih] ?? 0,
      gelecek: tarih > bugun,
    };
  });
}

export interface MukabelePlani {
  gunlukHedef: number; // sayfa
  beklenen: number; // bugünün sonuna kadar okunmuş olması gereken
  okunan: number; // Ramazan başından bugüne
  bugunOkunan: number;
  fark: number; // okunan - beklenen (negatifse geride)
  yuzde: number; // 0..100, bir hatime göre
}

/** Ramazan boyunca bir hatim: 604 sayfa, gün sayısına bölünür. */
export function mukabelePlani(r: RamazanBilgisi, bugun: string, hatim: HatimDurumu): MukabelePlani {
  const gunlukHedef = Math.ceil(MUSHAF_SAYFA / r.toplam);
  const beklenen = Math.min(MUSHAF_SAYFA, gunlukHedef * r.gun);
  const okunan = okunanSayfa(hatim, r.bas, bugun);
  return {
    gunlukHedef,
    beklenen,
    okunan,
    bugunOkunan: hatim.gunluk[bugun] ?? 0,
    fark: okunan - beklenen,
    yuzde: Math.min(100, Math.round((okunan / MUSHAF_SAYFA) * 100)),
  };
}

export interface RamazanOzeti {
  oruc: number; // tutulan
  tutulamayan: number;
  teravih: number;
  sayfa: number;
}

export function ramazanOzeti(satirlar: GunlukSatiri[]): RamazanOzeti {
  return satirlar.reduce<RamazanOzeti>(
    (o, s) => ({
      oruc: o.oruc + (s.oruc === 'tuttu' ? 1 : 0),
      tutulamayan: o.tutulamayan + (s.oruc === 'tutamadi' ? 1 : 0),
      teravih: o.teravih + (s.teravih ? 1 : 0),
      sayfa: o.sayfa + s.sayfa,
    }),
    { oruc: 0, tutulamayan: 0, teravih: 0, sayfa: 0 },
  );
}
