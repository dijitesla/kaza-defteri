// "Kalan kaza" widget'ı (Android): toplam kalan kaza ve bugün kılınan. Dokununca Kaza kıl açılır.
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { sayiBicimle } from '../logic/kazaHesap';
import type { KazaWidgetVerisi } from '../logic/widget';
import { t } from '../metinler';

const GECE = '#1C2541';
const ALTIN = '#D4A853';
const BEYAZ = '#FFFFFF';
const SOLUK = '#C9CFE0';

export function KazaWidget({ veri }: { veri: KazaWidgetVerisi | null }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: veri ? 'kazadefteri://kaza-kil' : 'kazadefteri://' }}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: GECE,
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      {veri ? (
        <>
          <TextWidget text={t('widget.kalan')} maxLines={1} style={{ color: SOLUK, fontSize: 12 }} />
          <TextWidget text={sayiBicimle(veri.kalan)} maxLines={1} style={{ color: BEYAZ, fontSize: 26, fontWeight: 'bold' }} />
          <TextWidget text={t('widget.bugunKilinan', { n: veri.bugun })} maxLines={1} style={{ color: ALTIN, fontSize: 12 }} />
        </>
      ) : (
        <TextWidget text={t('widget.kurulumKaza')} maxLines={3} style={{ color: BEYAZ, fontSize: 12 }} />
      )}
    </FlexWidget>
  );
}
