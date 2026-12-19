import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';

const mockQueues = [
  { id: 'one', title: 'Registration for first years', requirements: ['NRC', 'Result slip', 'Proof of payment'] },
  { id: 'two', title: 'Course verification', requirements: [] },
];

export default function QueuesScreen() {
  const [joined, setJoined] = useState<Record<string, number>>({});
  const [offlinePending, setOfflinePending] = useState(false);
  const [online, setOnline] = useState(true);

  function join(queueId: string) {
    if (!online) {
      setOfflinePending(true);
      return;
    }
    setJoined((current) => ({ ...current, [queueId]: current[queueId] ?? 3 }));
    setOfflinePending(false);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Join queues</ThemedText>
          <Pressable onPress={() => setOnline((current) => !current)} style={styles.connection}>
            <ThemedText type="smallBold">{online ? 'Mock connection: online' : 'Mock connection: offline'}</ThemedText>
          </Pressable>
          {mockQueues.map((queue) => (
            <View key={queue.id} style={styles.card}>
              <ThemedText type="subtitle" style={styles.cardTitle}>{queue.title}</ThemedText>
              {queue.requirements.length > 0 && (
                <View style={styles.requirements}>
                  <ThemedText type="smallBold">Requirements</ThemedText>
                  {queue.requirements.map((item) => (
                    <ThemedText key={item} type="small">• {item}</ThemedText>
                  ))}
                </View>
              )}
              {joined[queue.id] ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Position {joined[queue.id]} · up-next notice will appear when your turn starts
                </ThemedText>
              ) : (
                <Pressable onPress={() => join(queue.id)} style={styles.button}>
                  <ThemedText type="smallBold">Join queue</ThemedText>
                </Pressable>
              )}
            </View>
          ))}
          {offlinePending && (
            <ThemedText type="small" themeColor="textSecondary">
              Queue join is queued locally and will sync when online.
            </ThemedText>
          )}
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
  cardTitle: { fontSize: 24, lineHeight: 32 },
  requirements: { gap: Spacing.one },
  button: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  connection: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, padding: Spacing.three },
});
