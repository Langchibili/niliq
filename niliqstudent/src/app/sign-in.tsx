import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { requestStudentOtp, verifyStudentSignIn } from '@/services/student-api';

export default function SignInScreen() {
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function requestCode() {
    if (!studentId.trim() || !email.includes('@')) {
      setMessage('Enter a student ID and valid email.');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      await requestStudentOtp(studentId, email);
      setCodeSent(true);
      setMessage('If this account is eligible, a verification code was sent.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not request a verification code.');
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyCode() {
    if (!/^\d{6}$/.test(code)) {
      setMessage('Enter the six-digit email verification code.');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      await verifyStudentSignIn(studentId, email, code);
      router.replace('/');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Student sign-in</ThemedText>
          <View style={styles.field}>
            <ThemedText type="smallBold">Student ID</ThemedText>
            <TextInput
              autoCapitalize="characters"
              value={studentId}
              onChangeText={setStudentId}
              style={styles.input}
            />
          </View>
          <View style={styles.field}>
            <ThemedText type="smallBold">Email</ThemedText>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
            />
          </View>
          {codeSent && (
            <View style={styles.field}>
              <ThemedText type="smallBold">Email verification code</ThemedText>
              <TextInput
                keyboardType="number-pad"
                maxLength={6}
                value={code}
                onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
                style={styles.input}
              />
            </View>
          )}
          {message ? <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText> : null}
          <Pressable
            disabled={submitting}
            onPress={() => void (codeSent ? verifyCode() : requestCode())}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <ThemedText type="smallBold">
              {submitting ? 'Please wait…' : codeSent ? 'Verify and sign in' : 'Send code'}
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => router.push('/enrollment')}>
            <ThemedText type="linkPrimary">Set up attendance profile</ThemedText>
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
  field: { gap: Spacing.one },
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, padding: Spacing.two, minHeight: 48 },
  button: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  pressed: { opacity: 0.7 },
});
