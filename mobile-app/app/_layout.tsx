import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../contexts/AuthContext';
import { RideProvider } from '../contexts/RideContext';
import { Colors } from '../constants/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <RideProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="booking" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="tracking" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="driver-register" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
      </RideProvider>
    </AuthProvider>
  );
}
