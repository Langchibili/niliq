import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { homeAreasForPolicy, parseStudentPolicy } from '../../../modules/niliq-attendance/src/attendance-policy';

export default function HomeScreen() {
  const policy = parseStudentPolicy({
    allowAttendanceTaking: process.env.EXPO_PUBLIC_ALLOW_ATTENDANCE !== 'false',
    allowQueueManagement: process.env.EXPO_PUBLIC_ALLOW_QUEUES !== 'false',
  }, {
    allowAttendanceTaking: true,
    allowQueueManagement: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  });
  const onboarded = process.env.EXPO_PUBLIC_ONBOARDING_COMPLETE !== 'false';

  const areas = homeAreasForPolicy(policy);
  const attendanceEnabled = areas.includes('attendance');
  const queuesEnabled = areas.includes('queues');

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.header}>
          <ThemedText type="title" style={styles.title}>NILIQ Student</ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            Attendance and campus services
          </ThemedText>
          <Pressable onPress={() => router.push('/sign-in')} style={styles.signInButton}>
            <ThemedText type="smallBold">Student sign-in</ThemedText>
          </Pressable>
        </ThemedView>

        {!onboarded ? (
          <ThemedView style={styles.disabledMessage}>
            <ThemedText type="subtitle" style={styles.title}>Set up attendance profile</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
              Finish campus detection, sign-in, consent, face template and signature before attendance can open.
            </ThemedText>
            <Pressable
              onPress={() => router.push('/enrollment')}
              style={({ pressed }) => [styles.areaCard, pressed && styles.pressed]}>
              <ThemedText type="subtitle">Set up attendance profile</ThemedText>
            </Pressable>
          </ThemedView>
        ) : attendanceEnabled || queuesEnabled ? (
          <ThemedView style={styles.areaContainer}>
            {attendanceEnabled && (
              <Pressable
                onPress={() => router.push('/attendance')}
                style={({ pressed }) => [styles.areaCard, pressed && styles.pressed]}>
                <ThemedText type="subtitle">Take attendance</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Check in to an open lecture and view missed lectures or absence reasons.
                </ThemedText>
              </Pressable>
            )}
            {queuesEnabled && (
              <Pressable
                onPress={() => router.push('/queues')}
                style={({ pressed }) => [styles.areaCard, pressed && styles.pressed]}>
                <ThemedText type="subtitle">Join queues</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Join a branch queue and see your position or up-next notice.
                </ThemedText>
              </Pressable>
            )}
          </ThemedView>
        ) : (
          <ThemedView style={styles.disabledMessage}>
            <ThemedText type="subtitle" style={styles.title}>Campus services are unavailable</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
              This school has not switched on attendance or queues yet.
            </ThemedText>
          </ThemedView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
  },
  title: {
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.four,
  },
  areaContainer: {
    width: '100%',
    gap: Spacing.three,
    marginTop: Spacing.five,
  },
  areaCard: {
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: '#60646C',
    borderRadius: Spacing.three,
    padding: Spacing.four,
  },
  signInButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#60646C',
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  disabledMessage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
  },
  centerText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
