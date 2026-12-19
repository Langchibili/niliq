import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { attendanceStartBlockedReason, shouldAdvertiseBluetooth } from '@/lib/admin-policy';
import { BottomTabInset, Spacing } from '@/constants/theme';

export default function AttendanceScreen() {
  const [lectureTitle, setLectureTitle] = useState('');
  const [roomName, setRoomName] = useState('');
  const [message, setMessage] = useState('');
  const [running, setRunning] = useState(false);
  const [policy] = useState({
    allowAttendanceTaking: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  });

  function startAttendance() {
    const blocked = attendanceStartBlockedReason(policy);
    if (blocked) {
      setMessage(blocked);
      return;
    }
    if (!lectureTitle.trim() || !roomName.trim()) {
      setMessage('Choose or geofence a room and enter a lecture code or title.');
      return;
    }
    setRunning(true);
    setMessage(
      shouldAdvertiseBluetooth(policy)
        ? 'Attendance open. The native module will broadcast the backend rotating token.'
        : 'Attendance open. Bluetooth is not required, so no BLE token is advertised.',
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Start attendance</ThemedText>
          <TextInput
            value={roomName}
            onChangeText={setRoomName}
            placeholder="Humanities Building, Room 1"
            style={styles.input}
          />
          <TextInput
            value={lectureTitle}
            onChangeText={setLectureTitle}
            placeholder="Lecture code or title"
            style={styles.input}
          />
          <View style={styles.card}>
            <ThemedText type="smallBold">Live check-in count</ThemedText>
            <ThemedText type="title" style={styles.count}>{running ? '0' : '—'}</ThemedText>
          </View>
          {message ? <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText> : null}
          <Pressable onPress={startAttendance} style={styles.primary}>
            <ThemedText type="smallBold" style={styles.primaryText}>{running ? 'Attendance running' : 'Start attendance taking'}</ThemedText>
          </Pressable>
          <Pressable onPress={() => router.push('/owner')}>
            <ThemedText type="linkPrimary">Open room/place geofencing</ThemedText>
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
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, minHeight: 52, paddingHorizontal: Spacing.three },
  card: { borderWidth: 1, borderColor: '#60646C', borderRadius: 16, alignItems: 'center', padding: Spacing.four },
  count: { fontSize: 48, lineHeight: 52 },
  primary: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  primaryText: { color: '#FFFFFF' },
});
