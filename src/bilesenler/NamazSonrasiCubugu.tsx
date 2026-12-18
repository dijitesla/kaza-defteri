import { Pressable, StyleSheet, Text, View } from 'react-native';
import { olcu, renk, yaziTipi } from '../tema';

interface Dugme {
  metin: string;
  onPress: () => void;
}

/** "Kıldım"dan sonra birkaç saniye görünen çubuk: kısa metin ve iki düğme (tesbihat, kaza). */
export function NamazSonrasiCubugu({ metin, dugmeler }: { metin: string; dugmeler: Dugme[] }) {
  return (
    <View style={stil.cubuk} accessibilityLiveRegion="polite">
      <Text style={stil.metin}>{metin}</Text>
      <View style={stil.dugmeler}>
        {dugmeler.map((d) => (
          <Pressable
            key={d.metin}
            onPress={d.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [stil.dugme, pressed && { opacity: 0.75 }]}
          >
            <Text style={stil.dugmeMetin}>{d.metin}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const stil = StyleSheet.create({
  cubuk: { backgroundColor: renk.gece, borderRadius: olcu.kartYaricap - 2, padding: 12, gap: 10 },
  metin: { fontFamily: yaziTipi.normal, fontSize: 14, color: renk.beyaz },
  dugmeler: { flexDirection: 'row', gap: 8 },
  dugme: {
    flex: 1,
    minHeight: olcu.dokunmaMin,
    borderRadius: olcu.dugmeYaricap,
    backgroundColor: renk.altin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  dugmeMetin: { fontFamily: yaziTipi.kalin, fontSize: 14, color: renk.altinUstu },
});
