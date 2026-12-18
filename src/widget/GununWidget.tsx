// "Günün kartı" widget'ı (Android): günün ayeti, hadisi, duası ya da esması. Dokununca uygulama açılır.
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { kisalt, type GununIcerigi } from '../logic/gunun';
import { t, type MetinAnahtari } from '../metinler';

const GECE = '#1C2541';
const ALTIN = '#D4A853';
const BEYAZ = '#FFFFFF';
const SOLUK = '#C9CFE0';

const ETIKET: Record<GununIcerigi['tur'], MetinAnahtari> = {
  ayet: 'gunun.ayet',
  hadis: 'gunun.hadis',
  dua: 'gunun.dua',
  esma: 'gunun.esma',
};

export function GununWidget({ icerik }: { icerik: GununIcerigi }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: GECE,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between' }}>
        <TextWidget text={t(ETIKET[icerik.tur]).toLocaleUpperCase('tr-TR')} maxLines={1} style={{ color: ALTIN, fontSize: 11, fontWeight: 'bold' }} />
        {icerik.baslik ? (
          <TextWidget text={icerik.baslik} maxLines={1} truncate="END" style={{ color: BEYAZ, fontSize: 12, fontWeight: 'bold' }} />
        ) : null}
      </FlexWidget>
      <TextWidget text={kisalt(icerik.metin, 220)} maxLines={5} truncate="END" style={{ color: BEYAZ, fontSize: 13 }} />
      <TextWidget text={icerik.kaynak} maxLines={1} truncate="END" style={{ color: SOLUK, fontSize: 11 }} />
    </FlexWidget>
  );
}
