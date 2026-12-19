import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import {
  getOpenStudentQueues,
  getStudentQueuePosition,
  getStudentToken,
  joinStudentQueue,
  StudentApiError,
  type QueuePosition,
  type StudentQueue,
} from '@/services/student-api';

function progressFor(entry: QueuePosition) {
  const progress = entry.position <= 1
    ? 1
    : Math.max(0, Math.min(1, (entry.queueLength - entry.position + 1) / Math.max(entry.queueLength, 1)));
  const color =
    entry.position === 1 ? '#16A34A' : progress >= 0.5 ? '#2563EB' : progress >= 0.25 ? '#EAB308' : '#DC2626';
  return { percent: Math.round(progress * 100), color };
}

function etaText(minutes: number | null): string {
  if (minutes === null) return 'Available after five active entries and completed service times are recorded.';
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

export default function QueuesScreen() {
  const [token, setToken] = useState<string | null>(null);
  const [queues, setQueues] = useState<StudentQueue[]>([]);
  const [positions, setPositions] = useState<Record<string, QueuePosition>>({});
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const savedToken = await getStudentToken();
        if (!active) return;
        setToken(savedToken);
        if (!savedToken) {
          setQueues([]);
          setPositions({});
          return;
        }
        const openQueues = await getOpenStudentQueues(savedToken);
        if (active) setQueues(openQueues);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load queues.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    const authToken = token ?? '';
    if (!authToken || queues.length === 0) return;
    let active = true;
    async function refreshPositions() {
      const results: (readonly [string, QueuePosition | null])[] = await Promise.all(
        queues.map(async (queue): Promise<readonly [string, QueuePosition | null]> => {
          try {
            return [
              queue.documentId,
              await getStudentQueuePosition(authToken, queue.documentId),
            ] as const;
          } catch (positionError) {
            if (positionError instanceof StudentApiError && positionError.status === 404) {
              return [queue.documentId, null];
            }
            throw positionError;
          }
        }),
      );
      if (!active) return;
      setPositions((current) => {
        const next = { ...current };
        for (const result of results) {
          if (result[1]) next[result[0]] = result[1];
          else delete next[result[0]];
        }
        return next;
      });
    }
    const poll = () => {
      void refreshPositions().catch((positionError: unknown) => {
        if (active) {
          setError(positionError instanceof Error ? positionError.message : 'Could not refresh queue positions.');
        }
      });
    };
    poll();
    const interval = setInterval(poll, 10_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [queues, token]);

  async function join(queue: StudentQueue) {
    if (!token) return;
    setJoining(queue.documentId);
    setError('');
    try {
      const entry = await joinStudentQueue(token, queue.documentId);
      setPositions((current) => ({ ...current, [queue.documentId]: entry }));
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : 'Could not join this queue.');
    } finally {
      setJoining(null);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Join queues</ThemedText>
          <Pressable onPress={() => setReloadKey((current) => current + 1)} style={styles.refresh}>
            <ThemedText type="smallBold">Refresh queues</ThemedText>
          </Pressable>
          {!token && !loading && (
            <View style={styles.card}>
              <ThemedText type="subtitle" style={styles.cardTitle}>Sign in to join a queue</ThemedText>
              <Pressable onPress={() => router.push('/sign-in')} style={styles.button}>
                <ThemedText type="smallBold">Student sign-in</ThemedText>
              </Pressable>
            </View>
          )}
          {loading && <ThemedText type="small">Loading queues…</ThemedText>}
          {error ? <ThemedText type="small" themeColor="textSecondary">{error}</ThemedText> : null}
          {!loading && token && queues.length === 0 && !error && (
            <ThemedText type="small" themeColor="textSecondary">
              No open queues are available for your branch.
            </ThemedText>
          )}
          {queues.map((queue) => {
            const entry = positions[queue.documentId];
            const progress = entry ? progressFor(entry) : null;
            return (
              <View key={queue.documentId} style={styles.card}>
                <ThemedText type="subtitle" style={styles.cardTitle}>{queue.title}</ThemedText>
                {queue.date ? (
                  <ThemedText type="small" themeColor="textSecondary">{queue.date}</ThemedText>
                ) : null}
                {queue.requirements.length > 0 && (
                  <View style={styles.requirements}>
                    <ThemedText type="smallBold">Requirements</ThemedText>
                    {queue.requirements.map((item, index) => (
                      <ThemedText key={`${queue.documentId}-requirement-${index}`} type="small">
                        • {item}
                      </ThemedText>
                    ))}
                  </View>
                )}
                {entry && progress ? (
                  <View style={styles.progressSection}>
                    <ThemedText type="smallBold">
                      Position {entry.position} of {entry.queueLength}
                      {entry.state === 'called' ? ' · Please proceed' : ''}
                    </ThemedText>
                    <View
                      accessible
                      accessibilityRole="progressbar"
                      accessibilityLabel="Queue progress toward the first position"
                      accessibilityValue={{ min: 0, max: 100, now: progress.percent }}
                      style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${progress.percent}%`, backgroundColor: progress.color },
                        ]}
                      />
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                      {progress.percent}% toward first position
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      Estimated time to first position: {etaText(entry.etaMinutes)}
                    </ThemedText>
                  </View>
                ) : (
                  <Pressable
                    disabled={joining === queue.documentId}
                    onPress={() => void join(queue)}
                    style={styles.button}>
                    <ThemedText type="smallBold">
                      {joining === queue.documentId ? 'Joining…' : 'Join queue'}
                    </ThemedText>
                  </Pressable>
                )}
              </View>
            );
          })}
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
  progressSection: { gap: Spacing.one },
  progressTrack: { height: 12, overflow: 'hidden', borderRadius: 6, backgroundColor: '#E5E7EB' },
  progressFill: { height: '100%', borderRadius: 6 },
  button: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  refresh: { alignSelf: 'center', padding: Spacing.two },
});
