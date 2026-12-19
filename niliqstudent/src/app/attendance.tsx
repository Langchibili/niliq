import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';

export default function AttendanceScreen() {
  const [permissionMessage, setPermissionMessage] = useState(
    'Location, Bluetooth and camera are requested only while needed for attendance.',
  );
  const [offline] = useState(false);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Take attendance</ThemedText>
          <View style={styles.card}>
            <ThemedText type="subtitle" style={styles.cardTitle}>Required checks</ThemedText>
            <ThemedText type="small">GPS · When the session setting requires it</ThemedText>
            <ThemedText type="small">Bluetooth · When the session setting requires it</ThemedText>
            <ThemedText type="small">Face · Liveness plus a match of at least 85%</ThemedText>
          </View>
          {offline && (
            <View style={styles.notice}>
              <ThemedText type="smallBold">Offline check-in queued</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                The signed result will sync automatically when a connection returns. Peer check-in remains unavailable offline.
              </ThemedText>
            </View>
          )}
          <ThemedText type="small" themeColor="textSecondary">{permissionMessage}</ThemedText>
          <Pressable onPress={() => setPermissionMessage('Location is used while the app is open. If denied, explain the campus check and offer a retry without background tracking.')}>
            <ThemedText type="linkPrimary">Review permission requirements</ThemedText>
          </Pressable>
          <Pressable onPress={() => router.push('/peer')} style={styles.button}>
            <ThemedText type="smallBold">Check in a classmate</ThemedText>
          </Pressable>
          <Pressable onPress={() => router.push('/missed')} style={styles.buttonSecondary}>
            <ThemedText type="smallBold">Missed lectures and reasons</ThemedText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  content: { gap: Spacing.three, padding: Spacing.four, paddingBottom: BottomTabInset + Spacing.three },
  title: { textAlign: 'center', fontSize: 36, lineHeight: 42 },
  card: { borderWidth: 1, borderColor: '#60646C', borderRadius: 16, gap: Spacing.one, padding: Spacing.three },
  cardTitle: { fontSize: 24, lineHeight: 32 },
  notice: { borderRadius: 12, backgroundColor: '#FFF4CE', padding: Spacing.three, gap: Spacing.one },
  button: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  buttonSecondary: { borderRadius: 12, borderWidth: 1, borderColor: '#60646C', alignItems: 'center', padding: Spacing.two },
});
