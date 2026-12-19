import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { strictnessWarning, type AttendancePolicySnapshot } from '@/lib/admin-policy';
import { BottomTabInset, Spacing } from '@/constants/theme';

const settings: Array<{ key: keyof AttendancePolicySnapshot; label: string }> = [
  { key: 'allowAttendanceTaking', label: 'Allow attendance taking' },
  { key: 'takeAttendanceWithoutGeofencingVenue', label: 'Allow attendance without location' },
  { key: 'takeAttendanceWithoutBluetooth', label: 'Allow attendance without Bluetooth' },
  { key: 'takeAttendanceWithoutImageRecognition', label: 'Allow attendance without face recognition' },
];

export default function StrictnessScreen() {
  const [values, setValues] = useState<AttendancePolicySnapshot>({
    allowAttendanceTaking: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  });
  const [notice, setNotice] = useState('');

  function changeValue(key: keyof AttendancePolicySnapshot, value: boolean) {
    setValues((current) => ({ ...current, [key]: value }));
    setNotice(`${strictnessWarning(key)} Change applies to sessions started afterwards.`);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>School strictness</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Values shown with source level: Branch in this mock.
          </ThemedText>
          {settings.map((setting) => (
            <View key={setting.key} style={styles.row}>
              <View style={styles.copy}>
                <ThemedText type="smallBold">{setting.label}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Effective: {values[setting.key] ? 'On' : 'Off'} · Source: Branch
                </ThemedText>
              </View>
              <Switch
                value={values[setting.key]}
                onValueChange={(value) => changeValue(setting.key, value)}
              />
            </View>
          ))}
          {notice ? (
            <View style={styles.warning}>
              <ThemedText type="smallBold">Before saving</ThemedText>
              <ThemedText type="small">{notice}</ThemedText>
            </View>
          ) : null}
          <Pressable onPress={() => setNotice('Mock save complete. Live backend persistence and audit row are pending.')} style={styles.primary}>
            <ThemedText type="smallBold" style={styles.primaryText}>Save scoped policies</ThemedText>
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
  row: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.three },
  copy: { flex: 1, paddingRight: Spacing.two, gap: Spacing.one },
  warning: { borderRadius: 12, backgroundColor: '#FFF4CE', gap: Spacing.one, padding: Spacing.three },
  primary: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  primaryText: { color: '#FFFFFF' },
});
