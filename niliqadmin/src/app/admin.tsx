import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';

export default function AppAdminScreen() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>App admin</ThemedText>
          <View style={styles.grid}>
            <Pressable onPress={() => router.push('/owner')} style={styles.card}>
              <ThemedText type="subtitle" style={styles.cardTitle}>Onboard places</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">Draw country, town, university, branch and building boundaries.</ThemedText>
            </Pressable>
            <Pressable onPress={() => router.push('/courses')} style={styles.card}>
              <ThemedText type="subtitle" style={styles.cardTitle}>Manage courses</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">Edit course codes and entries with app-admin authority.</ThemedText>
            </Pressable>
            <Pressable onPress={() => router.push('/rebind')} style={styles.card}>
              <ThemedText type="subtitle" style={styles.cardTitle}>Approve rebind</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">Review a student device rebind and create an audited binding change.</ThemedText>
            </Pressable>
            <Pressable onPress={() => router.push('/strictness')} style={styles.card}>
              <ThemedText type="subtitle" style={styles.cardTitle}>Strictness</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">Review effective policy values and save scoped overrides.</ThemedText>
            </Pressable>
          </View>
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
  grid: { gap: Spacing.three },
  card: { borderWidth: 1, borderColor: '#60646C', borderRadius: 16, gap: Spacing.one, padding: Spacing.three },
  cardTitle: { fontSize: 24, lineHeight: 32 },
});
