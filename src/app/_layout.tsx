import { Lora_600SemiBold } from '@expo-google-fonts/lora';
import { Poppins_400Regular, Poppins_600SemiBold } from '@expo-google-fonts/poppins';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { koyuTema, renk, yaziTipi } from '../tema';
import { useBildirimCevaplari } from '../useBildirimCevaplari';
import { useVeri, VeriSaglayici } from '../veri';

SplashScreen.preventAutoHideAsync();

export default function KokDuzen() {
  const [fontlarHazir, fontHatasi] = useFonts({
    Lora_600SemiBold,
    Poppins_400Regular,
    Poppins_600SemiBold,
  });
  const fontlar = fontlarHazir || fontHatasi != null;

  return (
    <VeriSaglayici>
      {(veriHazir) => (veriHazir && fontlar ? <Gezinme /> : null)}
    </VeriSaglayici>
  );
}

function Gezinme() {
  const { veri } = useVeri();
  const kurulumTamam = veri.ayarlar.kurulumTamam;
  useBildirimCevaplari();

  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return (
    <>
      <StatusBar style={koyuTema ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: renk.zemin },
          headerStyle: { backgroundColor: renk.zemin },
          headerTintColor: renk.metin,
          headerTitleStyle: { fontFamily: yaziTipi.kalin },
          headerShadowVisible: false,
        }}
      >
        <Stack.Protected guard={kurulumTamam}>
          <Stack.Screen name="(sekmeler)" />
          <Stack.Screen name="kaza-kil" />
          <Stack.Screen name="konum-sec" />
          <Stack.Screen name="kaza-bilgileri" />
          <Stack.Screen name="kaza-duzelt" />
          <Stack.Screen name="zikirmatik" />
          <Stack.Screen name="kible" />
          <Stack.Screen name="kaza-orucu" />
          <Stack.Screen name="dini-gunler" />
          <Stack.Screen name="esma" />
          <Stack.Screen name="sureler" />
          <Stack.Screen name="sure/[id]" />
          <Stack.Screen name="dualar" />
          <Stack.Screen name="imsakiye" />
          <Stack.Screen name="hatim" />
          <Stack.Screen name="zekat" />
          <Stack.Screen name="esma-ogren" />
          <Stack.Screen name="ramazan" />
        </Stack.Protected>
        <Stack.Protected guard={!kurulumTamam}>
          <Stack.Screen name="kurulum" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
