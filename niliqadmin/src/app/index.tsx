import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function HomeScreen() {
  const [selectedAudience, setSelectedAudience] = useState<string | null>(null);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.heroSection}>
          <ThemedText type="title" style={styles.title}>
            NILIQ
          </ThemedText>
          <ThemedText type="subtitle" style={styles.subtitle}>
            Choose your role
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.audienceContainer}>
          {['Lecturer', 'App admin'].map((audience) => (
            <Pressable
              key={audience}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedAudience === audience }}
              onPress={() => setSelectedAudience(audience)}
              style={({ pressed }) => [
                styles.audienceButton,
                selectedAudience === audience && styles.selectedAudienceButton,
                pressed && styles.pressed,
              ]}>
              <ThemedText type="subtitle" style={styles.audienceText}>
                {audience}
              </ThemedText>
            </Pressable>
          ))}
        </ThemedView>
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
    alignItems: 'center',
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  audienceContainer: {
    width: '100%',
    gap: Spacing.three,
    alignSelf: 'stretch',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
  },
  audienceButton: {
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#60646C',
    borderRadius: Spacing.four,
  },
  selectedAudienceButton: {
    borderColor: '#208AEF',
    backgroundColor: '#E6F4FE',
  },
  audienceText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
