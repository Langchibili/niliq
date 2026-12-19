import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';

export default function EnrollmentModeScreen() {
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState('');

  function clearStudent() {
    setStudentId('');
    setStudentName('');
    setConsent(false);
    setStatus('Student identifiers and in-memory enrollment state cleared.');
  }

  function enrollMock() {
    if (!studentId.trim() || !studentName.trim() || !consent) {
      setStatus('Enter the student ID/name and confirm consent before the mock enrollment.');
      return;
    }
    setStatus('Mock enrollment complete. Live vector and account creation must remain in the transactional backend flow; no selfie or vector is retained in this screen.');
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Enrollment mode</ThemedText>
          <View style={styles.notice}>
            <ThemedText type="smallBold">Host phone mode</ThemedText>
            <ThemedText type="small">Enrollment is consent-based. The host clears each student vector and identity immediately after completing or cancelling the flow.</ThemedText>
          </View>
          <TextInput value={studentId} onChangeText={setStudentId} placeholder="Student ID" style={styles.input} />
          <TextInput value={studentName} onChangeText={setStudentName} placeholder="Student name" style={styles.input} />
          <Pressable onPress={() => setConsent((current) => !current)} style={styles.choice}>
            <ThemedText type="smallBold">{consent ? 'Consent accepted' : 'Accept enrollment consent'}</ThemedText>
          </Pressable>
          {status ? <ThemedText type="small" themeColor="textSecondary">{status}</ThemedText> : null}
          <Pressable onPress={enrollMock} style={styles.primary}>
            <ThemedText type="smallBold" style={styles.primaryText}>Enroll and clear</ThemedText>
          </Pressable>
          <Pressable onPress={clearStudent} style={styles.secondary}>
            <ThemedText type="smallBold">Clear everything now</ThemedText>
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
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, minHeight: 52, paddingHorizontal: Spacing.three },
  choice: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, padding: Spacing.three },
  primary: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  primaryText: { color: '#FFFFFF' },
  secondary: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, alignItems: 'center', padding: Spacing.two },
});
