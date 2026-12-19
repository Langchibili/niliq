import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';

export default function PeerCheckInScreen() {
  const [studentId, setStudentId] = useState('');
  const [online, setOnline] = useState(true);
  const [status, setStatus] = useState('');

  function runGuestCheck() {
    if (!online) {
      setStatus('Borrowed-phone check-in is refused while offline. Guest vectors are never retained.');
      return;
    }
    if (!studentId.trim()) {
      setStatus('Enter the guest student ID.');
      return;
    }
    setStatus('Guest template downloaded into memory only; live match and template wipe remain on the native/device integration.');
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Check in a classmate</ThemedText>
          <View style={styles.notice}>
            <ThemedText type="smallBold">Host phone must be online</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Guest face verification is always required. The guest vector is cleared after the check.
            </ThemedText>
          </View>
          <Pressable onPress={() => setOnline((current) => !current)} style={styles.choice}>
            <ThemedText type="smallBold">{online ? 'Mock connection: online' : 'Mock connection: offline'}</ThemedText>
          </Pressable>
          <TextInput
            value={studentId}
            onChangeText={setStudentId}
            placeholder="Guest student ID"
            style={styles.input}
          />
          {status ? <ThemedText type="small" themeColor="textSecondary">{status}</ThemedText> : null}
          <Pressable onPress={runGuestCheck} style={styles.button}>
            <ThemedText type="smallBold">Verify guest face</ThemedText>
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
  notice: { borderRadius: 12, backgroundColor: '#FFF4CE', gap: Spacing.one, padding: Spacing.three },
  choice: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, padding: Spacing.three },
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, padding: Spacing.two, minHeight: 48 },
  button: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
});
