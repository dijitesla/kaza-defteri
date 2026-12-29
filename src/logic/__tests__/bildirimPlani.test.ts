import { vakitHadisi } from '../hadis';
import { varsayilanAyarlar } from '../depolama';
import { bildirimCevabi, bildirimPlani, bildirimVerisiOku, EYLEM, HAFTA_SONU_SAATI, kazaBildirimiCevabi, PLAN_GUN_SAYISI, soruZamani } from '../bildirimPlani';
import { gunOglesi, saatMetni } from '../tarih';
import type { Vakit } from '../../types';
import type { VakitAraligi } from '../vakitler';

// Sahte vakitler: sabah 05:00-06:30, öğle 13-16, ikindi 16-19, akşam 19-20:30, yatsı 20:30-ertesi 05:00.
function araliklar(gun: string): Record<Vakit, VakitAraligi> {
  const s = (saat: number, dk = 0) => {
    const d = gunOglesi(gun);
    d.setHours(saat, dk, 0, 0);
    return d;
  };
  return {
    sabah: { giris: s(5), cikis: s(6, 30) },
    ogle: { giris: s(13), cikis: s(16) },
    ikindi: { giris: s(16), cikis: s(19) },
    aksam: { giris: s(19), cikis: s(20, 30) },
    yatsi: { giris: s(20, 30), cikis: s(29) },
  };
}

const ayarlar = () => {
  const a = varsayilanAyarlar();
  a.konum = { ad: 'Ankara', enlem: 39.92, boylam: 32.85 };
  a.bildirim.yaklasmaDakika = 0; // yeni bildirim türleri ayrı testlerde
  a.bildirim.cumaBildirimi = false;
  a.bildirim.aylikOzet = false;
  a.bildirim.haftalikOzet = false;
  a.bildirim.gununBildirimi = false;
  return a;
};
const BUGUN = '2026-10-06';
const SIMDI = new Date(2026, 9, 6, 14, 0);
const plan = (o: Partial<Parameters<typeof bildirimPlani>[0]> = {}) =>
  bildirimPlani({ ayarlar: ayarlar(), gunluk: {}, bugun: BUGUN, simdi: SIMDI, araliklar, ...o });

describe('soruZamani', () => {
  const b = ayarlar().bildirim; // 30 dk, yatsı 23:00
  const a = araliklar(BUGUN);

  it('vakit çıkışından soruDakika önce', () => {
    expect(saatMetni(soruZamani('ogle', BUGUN, a.ogle, b))).toBe('15:30');
  });

  it('sabah: süre vaktin yarısından uzunsa vaktin ortası', () => {
    expect(saatMetni(soruZamani('sabah', BUGUN, a.sabah, b))).toBe('06:00'); // 30 dk ≤ 45 dk
    expect(saatMetni(soruZamani('sabah', BUGUN, a.sabah, { ...b, soruDakika: 60 }))).toBe('05:45'); // orta
  });

  it('yatsı: sabit saat', () => {
    const z = soruZamani('yatsi', BUGUN, a.yatsi, b);
    expect(z).toEqual(new Date(2026, 9, 6, 23, 0));
  });

  it('yatsı: girişten önceki saat gece yarısından sonra sayılır', () => {
    const z = soruZamani('yatsi', BUGUN, a.yatsi, { ...b, yatsiSoruSaati: '00:30' });
    expect(z).toEqual(new Date(2026, 9, 7, 0, 30));
  });

  it('yatsı: saat vakit çıktıktan sonraya düşerse çıkıştan soruDakika önce', () => {
    const z = soruZamani('yatsi', BUGUN, a.yatsi, { ...b, yatsiSoruSaati: '06:00' });
    expect(z).toEqual(new Date(2026, 9, 7, 4, 30));
  });
});

describe('bildirimPlani', () => {
  it('geçmiş zamanları atlar, sıralıdır, kimlik biçimi doğru', () => {
    const p = plan();
    expect(p[0].id).toBe('2026-10-06_ogle_soru'); // 15:30; öğle girişi 13:00 geçti
    expect(p.every((b) => b.zaman.getTime() > SIMDI.getTime())).toBe(true);
    const z = p.map((b) => b.zaman.getTime());
    expect([...z].sort((x, y) => x - y)).toEqual(z);
    expect(new Set(p.map((b) => b.id)).size).toBe(p.length);
  });

  it(`${PLAN_GUN_SAYISI} gün ileriye planlar`, () => {
    const p = plan();
    expect(p[p.length - 1].veri.gun).toBe('2026-10-11');
  });

  it('sınır verilirse en yakın bildirimleri tutar, son soruya uyarı eklenir', () => {
    const a = ayarlar();
    a.bildirim.yaklasmaDakika = 15;
    const tam = plan({ ayarlar: a });
    expect(tam.length).toBeGreaterThan(64);
    const p = plan({ ayarlar: a, sinir: 64 });
    expect(p).toHaveLength(64);
    expect(p.map((b) => b.id)).toEqual(tam.slice(0, 64).map((b) => b.id));
    const sonSoru = [...p].reverse().find((b) => b.kategori === 'SORU')!;
    expect(sonSoru.govde).toContain('uygulamayı bir kez aç');
  });

  it('metinler', () => {
    const p = plan();
    const giris = p.find((b) => b.id === '2026-10-06_ikindi_giris')!;
    expect(giris).toMatchObject({
      kategori: 'GIRIS',
      baslik: 'İkindi vakti girdi',
    });
    // Altında, Vakitler ekranındakiyle aynı vakit hadisi.
    const h = vakitHadisi('ikindi', giris.zaman);
    expect(giris.govde).toBe(`Ankara için ikindi vakti 16:00.\n\n${h.metin} (${h.kaynak})`);
    const soru = p.find((b) => b.id === '2026-10-06_ikindi_soru')!;
    expect(soru).toMatchObject({
      kategori: 'SORU',
      baslik: 'İkindi namazını kıldın mı?',
      govde: "İkindi vakti 19:00'te çıkıyor.",
    });
    expect(p.find((b) => b.id === '2026-10-06_yatsi_soru')!.govde).toBe(
      'Bugünün yatsı namazını işaretlemeyi unutma.',
    );
  });

  it('yalnızca son soru bildirimine "uygulamayı aç" uyarısı eklenir', () => {
    const p = plan();
    const uyarili = p.filter((b) => b.govde.includes('uygulamayı bir kez aç'));
    expect(uyarili).toHaveLength(1);
    expect(uyarili[0].id).toBe('2026-10-11_yatsi_soru');
  });

  it('kapalı vakit için bildirim yok', () => {
    const a = ayarlar();
    a.bildirim.vakitler.ikindi = false;
    expect(plan({ ayarlar: a }).some((b) => b.veri.vakit === 'ikindi')).toBe(false);
  });

  it('giriş bildirimi kapalıysa yalnızca soru gelir', () => {
    const a = ayarlar();
    a.bildirim.girisBildirimi = false;
    expect(plan({ ayarlar: a }).every((b) => b.kategori === 'SORU')).toBe(true);
  });

  it('cevaplanmış vaktin sorusu planlanmaz (SPEC 6.1.3)', () => {
    const p = plan({ gunluk: { '2026-10-06': { ogle: 'kilindi' } } });
    expect(p.some((b) => b.id === '2026-10-06_ogle_soru')).toBe(false);
    expect(p.some((b) => b.id === '2026-10-06_ikindi_soru')).toBe(true);
  });

  it('dünün yatsı sorusu gece yarısından sonra ise planlanır', () => {
    const a = ayarlar();
    a.bildirim.yatsiSoruSaati = '01:00';
    const p = plan({ ayarlar: a, simdi: new Date(2026, 9, 6, 0, 15) });
    expect(p[0].id).toBe('2026-10-05_yatsi_soru');
  });
});

describe('bildirimCevabi', () => {
  const veri = { gun: '2026-10-06', vakit: 'ogle', tur: 'soru' };

  it('Kıldım ve Kılamadım', () => {
    expect(bildirimCevabi({}, veri, 'KILDIM')).toEqual({ gun: '2026-10-06', vakit: 'ogle', cevap: 'kilindi' });
    expect(bildirimCevabi({}, veri, 'KILAMADIM')).toEqual({ gun: '2026-10-06', vakit: 'ogle', cevap: 'kilinamadi' });
  });

  it('Sonra ve bildirime dokunma kaydedilmez', () => {
    expect(bildirimCevabi({}, veri, 'SONRA')).toBeNull();
    expect(bildirimCevabi({}, veri, 'expo.modules.notifications.actions.DEFAULT')).toBeNull();
  });

  it('giriş bildiriminde yalnızca Kıldım var', () => {
    expect(bildirimCevabi({}, { ...veri, tur: 'giris' }, 'KILAMADIM')).toBeNull();
    expect(bildirimCevabi({}, { ...veri, tur: 'giris' }, 'KILDIM')).not.toBeNull();
  });

  it('zaten cevaplanmış vakit ikinci kez işlenmez', () => {
    expect(bildirimCevabi({ '2026-10-06': { ogle: 'kilinamadi' } }, veri, 'KILAMADIM')).toBeNull();
  });

  it('geçersiz veri', () => {
    expect(bildirimVerisiOku(null)).toBeNull();
    expect(bildirimVerisiOku({ gun: '2026-10-06', vakit: 'vitir', tur: 'soru' })).toBeNull();
    expect(bildirimVerisiOku({ gun: 'dün', vakit: 'ogle', tur: 'soru' })).toBeNull();
  });
});

describe('bildirimPlani: geçersiz zaman', () => {
  it('hesaplanamayan vakit (NaN) planlanmaz', () => {
    const bozuk = (gun: string) => ({ ...araliklar(gun), yatsi: { giris: new Date(NaN), cikis: new Date(NaN) } });
    const p = bildirimPlani({ ayarlar: ayarlar(), gunluk: {}, bugun: BUGUN, simdi: SIMDI, araliklar: bozuk });
    expect(p.some((b) => b.veri.vakit === 'yatsi')).toBe(false);
    expect(p.length).toBeGreaterThan(0);
  });
});

describe('yeni bildirim türleri', () => {
  it('vakit yaklaşıyor: girişten dk önce, cevaplanmış vakit için yok', () => {
    const a = ayarlar();
    a.bildirim.yaklasmaDakika = 15;
    const p = plan({ ayarlar: a, gunluk: { [BUGUN]: { aksam: 'kilindi' } } });
    const ikindi = p.find((b) => b.id === '2026-10-06_ikindi_yaklasma')!;
    expect(ikindi).toMatchObject({ kategori: 'BILGI', baslik: 'İkindi vaktine 15 dakika' });
    expect(saatMetni(ikindi.zaman)).toBe('15:45');
    expect(p.some((b) => b.id === '2026-10-06_aksam_yaklasma')).toBe(false);
  });

  it("sahur: yalnızca Ramazan günlerinde, imsaktan dk önce", () => {
    const ramazan = plan({ bugun: '2027-02-07', simdi: new Date(2027, 1, 7, 12) });
    const sahur = ramazan.filter((b) => b.veri.tur === 'sahur');
    expect(sahur[0].id).toBe('2027-02-08_sabah_sahur');
    expect(saatMetni(sahur[0].zaman)).toBe('04:15'); // imsak 05:00 − 45 dk
    expect(plan().some((b) => b.veri.tur === 'sahur')).toBe(false);
  });

  it('dini gün: saat 10:00, kandil metni', () => {
    const p = plan({ bugun: '2026-12-08', simdi: new Date(2026, 11, 8, 12) });
    const dg = p.filter((b) => b.veri.tur === 'dinigun');
    expect(dg.map((b) => b.baslik)).toEqual(['Üç Ayların Başlangıcı', 'Regaip Kandili']);
    expect(dg[1].govde).toBe('Bu gece Regaip Kandili. Hayırlı kandiller.');
    expect(saatMetni(dg[0].zaman)).toBe('10:00');
  });

  it('kapatılınca planlanmaz', () => {
    const a = ayarlar();
    a.bildirim.sahurDakika = 0;
    a.bildirim.diniGunBildirimi = false;
    const p = plan({ ayarlar: a, bugun: '2027-02-07', simdi: new Date(2027, 1, 7, 12) });
    expect(p.some((b) => b.veri.tur === 'sahur' || b.veri.tur === 'dinigun')).toBe(false);
  });

  it('bilgi bildirimine düğme cevabı kaydedilmez', () => {
    expect(bildirimCevabi({}, { gun: BUGUN, vakit: 'ogle', tur: 'yaklasma' }, 'KILDIM')).toBeNull();
  });
});

describe('Cuma ve kaza hedefi hatırlatmaları', () => {
  const tur = (t: string) => (l: ReturnType<typeof plan>) => l.filter((b) => b.veri.tur === t);

  const cumaAcik = () => {
    const a = ayarlar();
    a.bildirim.cumaBildirimi = true;
    return a;
  };

  it('Cuma günü öğle vaktinden bir saat önce, yalnızca Cuma', () => {
    const c = tur('cuma')(plan({ ayarlar: cumaAcik() }));
    expect(c).toHaveLength(1); // 6-11 Ekim arasında tek Cuma: 9 Ekim
    expect(c[0].zaman).toEqual(new Date(2026, 9, 9, 12, 0));
    expect(c[0].kategori).toBe('BILGI');
  });

  it('Cuma hatırlatması kapatılabilir', () => {
    expect(tur('cuma')(plan())).toHaveLength(0);
  });

  it('kaza hatırlatması yalnızca hedef varsa, her gün 21:00', () => {
    expect(tur('kaza')(plan())).toHaveLength(0);
    const a = ayarlar();
    a.gunlukHedef = 3;
    const k = tur('kaza')(plan({ ayarlar: a }));
    expect(k).toHaveLength(PLAN_GUN_SAYISI);
    expect(k[0].zaman).toEqual(new Date(2026, 9, 6, 21, 0));
    expect(k[0].govde).toContain('3');
  });

  it('bugünün hedefi tamamsa bugünkü kaza hatırlatması planlanmaz', () => {
    const a = ayarlar();
    a.gunlukHedef = 3;
    const k = tur('kaza')(plan({ ayarlar: a, bugunKilinanKaza: 3 }));
    expect(k).toHaveLength(PLAN_GUN_SAYISI - 1);
    expect(k[0].zaman).toEqual(new Date(2026, 9, 7, 21, 0));
  });

  it('bu bildirimler kayıt yapmaz', () => {
    expect(bildirimCevabi({}, { gun: BUGUN, vakit: 'ogle', tur: 'cuma' }, 'KILDIM')).toBeNull();
    expect(bildirimVerisiOku({ gun: BUGUN, vakit: 'yatsi', tur: 'kaza' })).toEqual({ gun: BUGUN, vakit: 'yatsi', tur: 'kaza' });
  });
});

describe('Ay sonu özeti hatırlatması', () => {
  const aySonu = (l: ReturnType<typeof plan>) => l.filter((b) => b.veri.tur === 'aySonu');
  const acik = () => {
    const a = ayarlar();
    a.bildirim.aylikOzet = true;
    return a;
  };

  it('ayın son günü 20:00, plan içinde ay sonu yoksa hiç', () => {
    expect(aySonu(plan({ ayarlar: acik() }))).toHaveLength(0); // 6-11 Ekim
    const l = aySonu(plan({ ayarlar: acik(), bugun: '2026-10-29', simdi: new Date(2026, 9, 29, 9, 0) }));
    expect(l).toHaveLength(1);
    expect(l[0].zaman).toEqual(new Date(2026, 9, 31, 20, 0));
    expect(l[0].kategori).toBe('BILGI');
  });

  it('kapatılabilir ve kayıt yapmaz', () => {
    expect(aySonu(plan({ bugun: '2026-10-29', simdi: new Date(2026, 9, 29, 9, 0) }))).toHaveLength(0);
    const v = bildirimVerisiOku({ gun: '2026-10-31', vakit: 'yatsi', tur: 'aySonu' });
    expect(v).toEqual({ gun: '2026-10-31', vakit: 'yatsi', tur: 'aySonu' });
    expect(bildirimCevabi({}, v!, 'KILDIM')).toBeNull();
  });
});

describe('Günün kartı bildirimi', () => {
  const gunun = (l: ReturnType<typeof plan>) => l.filter((b) => b.veri.tur === 'gunun');
  it('her gün 09:00, başlıkta tür, gövdede kısaltılmış metin; kapatılabilir', () => {
    const a = ayarlar();
    a.bildirim.gununBildirimi = true;
    const l = gunun(plan({ ayarlar: a }));
    expect(l).toHaveLength(PLAN_GUN_SAYISI - 1); // bugün 09:00 geçti (14:00)
    expect(l[0].zaman).toEqual(new Date(2026, 9, 7, 9, 0));
    expect(l[0].baslik).toMatch(/^Günün (ayeti|hadisi|duası|esması)/);
    expect(l[0].govde.length).toBeLessThanOrEqual(140);
    expect(bildirimCevabi({}, l[0].veri, 'KILDIM')).toBeNull();
    expect(gunun(plan())).toHaveLength(0);
  });
});

describe('haftalık özet bildirimi', () => {
  // 2026-10-06 Salı; planın içindeki Pazar 2026-10-11.
  const a = () => {
    const x = ayarlar();
    x.bildirim.vakitler = { sabah: false, ogle: false, ikindi: false, aksam: false, yatsi: false };
    x.bildirim.haftalikOzet = true;
    return x;
  };

  it('Pazar akşamı bir kez planlanır', () => {
    const p = plan({ ayarlar: a() }).filter((b) => b.veri.tur === 'haftaSonu');
    expect(p).toHaveLength(1);
    expect(p[0].zaman).toEqual(new Date(2026, 9, 11, HAFTA_SONU_SAATI, 0));
    expect(p[0].zaman.getDay()).toBe(0);
    expect(p[0]).toMatchObject({ kategori: 'BILGI', baslik: 'Haftanın özeti' });
  });

  it('ayar kapalıysa planlanmaz', () => {
    const x = a();
    x.bildirim.haftalikOzet = false;
    expect(plan({ ayarlar: x }).some((b) => b.veri.tur === 'haftaSonu')).toBe(false);
  });

  it('bildirim verisi okunur', () => {
    expect(bildirimVerisiOku({ gun: '2026-10-11', vakit: 'aksam', tur: 'haftaSonu' })).toEqual({
      gun: '2026-10-11',
      vakit: 'aksam',
      tur: 'haftaSonu',
    });
  });
});

describe('kaza hatırlatması "Kıldım" düğmesi', () => {
  const kalan = { sabah: 3, ogle: 10, ikindi: 10, aksam: 2, yatsi: 0, vitir: 4 };
  const veri = { gun: '2026-10-06', vakit: 'yatsi', tur: 'kaza' };

  it('kaza hatırlatması KAZA kategorisiyle planlanır', () => {
    const x = ayarlar();
    x.gunlukHedef = 2;
    const k = plan({ ayarlar: x }).filter((b) => b.veri.tur === 'kaza');
    expect(k.length).toBeGreaterThan(0);
    expect(k.every((b) => b.kategori === 'KAZA')).toBe(true);
  });

  it('en çok borcu olan vaktin kazası düşülür; eşitlikte önce gelen vakit', () => {
    expect(kazaBildirimiCevabi(kalan, [], veri, EYLEM.kildim)).toEqual({ vakit: 'ogle', id: 'bildirim-kaza-2026-10-06' });
  });

  it('aynı bildirim iki kez işlenmez', () => {
    const islem = { id: 'bildirim-kaza-2026-10-06', zaman: '', tur: 'kaza_kilindi' as const, vakit: 'ogle' as const, degisim: { ogle: -1 } };
    expect(kazaBildirimiCevabi(kalan, [islem], veri, EYLEM.kildim)).toBeNull();
  });

  it('borç yoksa, başka düğme ya da başka bildirimse bir şey yapılmaz', () => {
    const sifir = { sabah: 0, ogle: 0, ikindi: 0, aksam: 0, yatsi: 0, vitir: 0 };
    expect(kazaBildirimiCevabi(sifir, [], veri, EYLEM.kildim)).toBeNull();
    expect(kazaBildirimiCevabi(kalan, [], veri, 'expo.modules.notifications.actions.DEFAULT')).toBeNull();
    expect(kazaBildirimiCevabi(kalan, [], { ...veri, tur: 'soru' }, EYLEM.kildim)).toBeNull();
    expect(kazaBildirimiCevabi(kalan, [], 'bozuk', EYLEM.kildim)).toBeNull();
  });

  it('soru bildirimlerinin cevabı kaza düğmesinden etkilenmez', () => {
    expect(bildirimCevabi({}, veri, EYLEM.kildim)).toBeNull();
  });
});
