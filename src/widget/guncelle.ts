// Uygulama açıldığında ya da veri değiştiğinde widget'ları hemen yeniler (yalnızca Android).
import { Platform } from 'react-native';
import type { Islem, KazaDurumu } from '../types';

export function widgetiYenile(veri?: { kurulumTamam: boolean; kaza: KazaDurumu; islemler: Islem[] }): void {
  if (Platform.OS !== 'android') return;
  // Modül yalnızca Android'de yüklenir; web önizlemesinde ve iOS'ta yoktur.
  const { requestWidgetUpdate } = require('react-native-android-widget') as typeof import('react-native-android-widget');
  const g = require('./gorev') as typeof import('./gorev');
  requestWidgetUpdate({ widgetName: g.WIDGET_ADI, renderWidget: () => g.guncelWidget() }).catch(() => {});
  requestWidgetUpdate({ widgetName: g.KAZA_WIDGET_ADI, renderWidget: () => g.guncelKazaWidget(veri) }).catch(() => {});
  requestWidgetUpdate({ widgetName: g.GUNUN_WIDGET_ADI, renderWidget: () => g.guncelGununWidget() }).catch(() => {});
}
