import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { geofencePolygonValid } from '@/lib/admin-policy';
import { BottomTabInset, Spacing } from '@/constants/theme';

const levels = ['Country', 'Town', 'University', 'Branch', 'Building'];

export default function OwnerGeofenceScreen() {
  const [level, setLevel] = useState('Branch');
  const [name, setName] = useState('');
  const [pins, setPins] = useState<Array<[number, number]>>([]);
  const [message, setMessage] = useState('');

  function pinCorner() {
    setPins((current) => [...current, [1 + current.length * 0.001, 2 + current.length * 0.001]]);
  }

  function savePlace() {
    if (!name.trim()) {
      setMessage('Enter a place name.');
      return;
    }
    if (!geofencePolygonValid(pins)) {
      setMessage('Add at least three corners to save a geofence.');
      return;
    }
    setMessage(`${level} saved as ${level === 'Branch' ? `${name.trim()} campus` : name.trim()}.`);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Onboard places</ThemedText>
          <View style={styles.levels}>
            {levels.map((item) => (
              <Pressable key={item} onPress={() => setLevel(item)} style={[styles.level, level === item && styles.selected]}>
                <ThemedText type="smallBold">{item}</ThemedText>
              </Pressable>
            ))}
          </View>
          <TextInput value={name} onChangeText={setName} placeholder={level === 'Branch' ? 'Main / City name' : `${level} name`} style={styles.input} />
          <View style={styles.mapMock}>
            <ThemedText type="small" themeColor="textSecondary">Map boundary preview</ThemedText>
            <ThemedText type="smallBold">{pins.length} pinned corners</ThemedText>
          </View>
          <Pressable onPress={pinCorner} style={styles.secondary}>
            <ThemedText type="smallBold">Pin corner</ThemedText>
          </Pressable>
          {message ? <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText> : null}
          <Pressable onPress={savePlace} style={styles.primary}>
            <ThemedText type="smallBold" style={styles.primaryText}>Save place geofence</ThemedText>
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
  levels: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  level: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  selected: { borderColor: '#208AEF', backgroundColor: '#E6F4FE' },
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, minHeight: 52, paddingHorizontal: Spacing.three },
  mapMock: { borderWidth: 1, borderColor: '#60646C', borderRadius: 16, minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: Spacing.one },
  secondary: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, alignItems: 'center', padding: Spacing.two },
  primary: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  primaryText: { color: '#FFFFFF' },
});
