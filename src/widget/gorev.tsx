// Widget olayları (eklendi, periyodik güncelleme, boyut değişti). Uygulama kapalıyken arka planda çalışır.
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { depolama } from '../depolama';
import { kazaWidgetVerisi, widgetVerisi } from '../logic/widget';
import type { Islem, KazaDurumu } from '../types';
import { KazaWidget } from './KazaWidget';
import { VakitWidget } from './VakitWidget';

export const WIDGET_ADI = 'Vakitler';
export const KAZA_WIDGET_ADI = 'Kaza';

export async function guncelWidget() {
  const ayarlar = await depolama.ayarlariOku();
  return <VakitWidget veri={ayarlar.kurulumTamam ? widgetVerisi(ayarlar, new Date()) : null} />;
}

/** Veri verilirse onu kullanır (uygulama içinden, yazma bitmeden); yoksa depodan okur. */
export async function guncelKazaWidget(veri?: { kurulumTamam: boolean; kaza: KazaDurumu; islemler: Islem[] }) {
  const v =
    veri ??
    (await (async () => {
      const ayarlar = await depolama.ayarlariOku();
      return { kurulumTamam: ayarlar.kurulumTamam, kaza: await depolama.kazaOku(), islemler: await depolama.islemleriOku() };
    })());
  return <KazaWidget veri={v.kurulumTamam ? kazaWidgetVerisi(v.kaza, v.islemler, new Date()) : null} />;
}

export async function widgetGorevi(p: WidgetTaskHandlerProps): Promise<void> {
  const ad = p.widgetInfo.widgetName;
  if (ad !== WIDGET_ADI && ad !== KAZA_WIDGET_ADI) return;
  switch (p.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      p.renderWidget(ad === WIDGET_ADI ? await guncelWidget() : await guncelKazaWidget());
      break;
    default:
      break;
  }
}
