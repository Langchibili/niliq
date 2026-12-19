import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { validateAbsenceReason } from '../../modules/niliq-attendance/src/attendance-policy';

const missedLectures = [
  { id: 'lecture-1', title: 'Lecture 4 · Database systems', status: 'absent_with_reason' },
  { id: 'lecture-2', title: 'Lecture 5 · Database systems', status: 'absent_without_reason' },
];

export default function MissedLecturesScreen() {
  const [selected, setSelected] = useState('lecture-1');
  const [reason, setReason] = useState('');
  const [saved, setSaved] = useState('');

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Missed lectures</ThemedText>
          {missedLectures.map((lecture) => (
            <Pressable
              key={lecture.id}
              onPress={() => setSelected(lecture.id)}
              style={[styles.lecture, selected === lecture.id && styles.selected]}>
              <ThemedText type="smallBold">{lecture.title}</ThemedText>
              <ThemedText
                type="small"
                style={lecture.status === 'absent_without_reason' ? styles.red : styles.warning}>
                {lecture.status === 'absent_without_reason' ? 'Absent without reason' : 'Absent with reason'}
              </ThemedText>
            </Pressable>
          ))}
          <View style={styles.field}>
            <ThemedText type="smallBold">Absence reason</ThemedText>
            <TextInput
              multiline
              value={reason}
              onChangeText={setReason}
              placeholder="Write a short reason"
              style={styles.reason}
            />
          </View>
          {saved ? <ThemedText type="small" themeColor="textSecondary">{saved}</ThemedText> : null}
          <Pressable
            onPress={() => {
              const validation = validateAbsenceReason(reason);
              setSaved(validation || 'Absence reason is ready for live audit sync.');
            }}
            style={styles.button}>
            <ThemedText type="smallBold">Save reason</ThemedText>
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
  lecture: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, gap: Spacing.one, padding: Spacing.three },
  selected: { borderColor: '#208AEF' },
  warning: { color: '#8A5A00' },
  red: { color: '#B42318' },
  field: { gap: Spacing.one },
  reason: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, minHeight: 96, padding: Spacing.two, textAlignVertical: 'top' },
  button: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
});
