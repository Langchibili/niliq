import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { courseEditAllowed } from '@/lib/admin-policy';
import { BottomTabInset, Spacing } from '@/constants/theme';

export default function CoursesScreen() {
  const [code, setCode] = useState('P310');
  const [title, setTitle] = useState('Database systems');
  const [year, setYear] = useState('3');
  const [message, setMessage] = useState('');

  function save() {
    if (!courseEditAllowed('appAdmin')) {
      setMessage('Only an app admin can edit courses.');
      return;
    }
    if (!code.trim() || !title.trim() || !Number.isInteger(Number(year)) || Number(year) < 1) {
      setMessage('Enter a code, title and integer year of 1 or higher.');
      return;
    }
    setMessage('Mock course saved; live API persistence is pending.');
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Course management</ThemedText>
          <View style={styles.card}>
            <ThemedText type="smallBold">App-admin-only edit</ThemedText>
            <TextInput value={code} onChangeText={setCode} placeholder="Course code" style={styles.input} />
            <TextInput value={title} onChangeText={setTitle} placeholder="Course title" style={styles.input} />
            <TextInput value={year} onChangeText={setYear} keyboardType="number-pad" placeholder="Year" style={styles.input} />
          </View>
          {message ? <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText> : null}
          <Pressable onPress={save} style={styles.primary}>
            <ThemedText type="smallBold" style={styles.primaryText}>Save course</ThemedText>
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
  card: { borderWidth: 1, borderColor: '#60646C', borderRadius: 16, gap: Spacing.two, padding: Spacing.three },
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, minHeight: 52, paddingHorizontal: Spacing.three },
  primary: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  primaryText: { color: '#FFFFFF' },
});
