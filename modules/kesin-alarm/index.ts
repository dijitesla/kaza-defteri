// Android kesin alarm izni (modules/kesin-alarm, yerel Expo modülü). Diğer platformlarda izin gerekmez.
import { requireOptionalNativeModule } from 'expo-modules-core';

interface KesinAlarmModulu {
  izinVar(): boolean;
  ayariAc(): boolean;
  kaliciGuncelle?(liste: string, kanalAdi: string): boolean;
  kaliciKapat?(): boolean;
}

const modul = requireOptionalNativeModule<KesinAlarmModulu>('KesinAlarm');

/** Bildirimler tam dakikasında planlanabiliyor mu? Modül yoksa (web, iOS) true. */
export function kesinAlarmIzniVar(): boolean {
  try {
    return modul ? modul.izinVar() : true;
  } catch {
    return true;
  }
}

/** Uygulamanın kesin alarm ayarını açar; açamazsa false. */
export function kesinAlarmAyariniAc(): boolean {
  try {
    return modul ? modul.ayariAc() : false;
  } catch {
    return false;
  }
}

/** Bildirim çubuğundaki sıradaki vakit bildirimini günceller (yalnızca Android). */
export function kaliciBildirimGuncelle(liste: { zaman: number; baslik: string; govde: string }[], kanalAdi: string): void {
  try {
    modul?.kaliciGuncelle?.(JSON.stringify(liste), kanalAdi);
  } catch {
    // modül eski sürümse ya da bildirim izni yoksa sessizce geç
  }
}

export function kaliciBildirimKapat(): void {
  try {
    modul?.kaliciKapat?.();
  } catch {
    // yok say
  }
}
