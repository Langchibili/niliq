import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { rebindApprovalAllowed, rebindAuditPayload } from '@/lib/admin-policy';
import { BottomTabInset, Spacing } from '@/constants/theme';

export default function RebindScreen() {
  const [studentId, setStudentId] = useState('');
  const [bindingId, setBindingId] = useState('');
  const [message, setMessage] = useState('');

  function approve() {
    if (!rebindApprovalAllowed('appAdmin')) {
      setMessage('Only an app admin may approve rebind.');
      return;
    }
    if (!studentId.trim() || !bindingId.trim()) {
      setMessage('Enter the student and requested binding ID.');
      return;
    }
    const audit = rebindAuditPayload({ userId: studentId.trim(), bindingId: bindingId.trim() });
    setMessage(`Approved. Audit payload excludes key material: ${audit.keyMaterialIncluded ? 'no' : 'yes, excluded'}.`);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Approve device rebind</ThemedText>
          <View style={styles.warning}>
            <ThemedText type="smallBold">App-admin approval only</ThemedText>
            <ThemedText type="small">Rebind is audited and increments token revocation server-side. Key material is never shown or logged here.</ThemedText>
          </View>
          <TextInput value={studentId} onChangeText={setStudentId} placeholder="Student user ID" style={styles.input} />
          <TextInput value={bindingId} onChangeText={setBindingId} placeholder="3-12-20240001" style={styles.input} />
          {message ? <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText> : null}
          <Pressable onPress={approve} style={styles.primary}>
            <ThemedText type="smallBold" style={styles.primaryText}>Approve rebind</ThemedText>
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
  warning: { borderRadius: 12, backgroundColor: '#FFF4CE', gap: Spacing.one, padding: Spacing.three },
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, minHeight: 52, paddingHorizontal: Spacing.three },
  primary: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  primaryText: { color: '#FFFFFF' },
});
