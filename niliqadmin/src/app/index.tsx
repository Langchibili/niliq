import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { adminAudienceChoices } from '@/lib/admin-policy';

export default function HomeScreen() {
  const [selectedAudience, setSelectedAudience] = useState<string | null>('Lecturer');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeRequested, setCodeRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const apiBaseUrl =
    process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ||
    'http://127.0.0.1:1387';

  async function requestCode() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${apiBaseUrl}/api/auth-flow/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'email',
          purpose: 'staff_login',
          identifier: email.trim(),
        }),
      });
      if (!response.ok) throw new Error('The verification code could not be requested.');
      setCodeRequested(true);
      setMessage('If this account is eligible, a verification code has been sent.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Sign-in request failed.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${apiBaseUrl}/api/auth-flow/sign-in/staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message || 'Sign-in failed.');
      const root = payload?.data ?? payload;
      const accountType = root?.user?.accountType;
      setMessage('Sign-in successful.');
      if (accountType === 'universityAdmin' || accountType === 'branchAdmin') {
        router.replace('/strictness');
      } else if (accountType === 'appAdmin') {
        router.replace('/admin');
      } else {
        router.replace('/attendance');
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedView style={styles.heroSection}>
            <ThemedText type="title" style={styles.title}>
              NILIQ
            </ThemedText>
            {!selectedAudience && (
              <ThemedText type="subtitle" style={styles.subtitle}>
                Choose your role
              </ThemedText>
            )}
          </ThemedView>

          {!selectedAudience && (
            <ThemedView style={styles.audienceContainer}>
              {adminAudienceChoices().map((audience) => (
                <Pressable
                  key={audience}
                  accessibilityRole="button"
                  accessibilityState={{ selected: false }}
                  onPress={() => setSelectedAudience(audience)}
                  style={({ pressed }) => [
                    styles.audienceButton,
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText type="subtitle" style={styles.audienceText}>
                    {audience}
                  </ThemedText>
                </Pressable>
              ))}
            </ThemedView>
          )}

          {selectedAudience && (
            <ThemedView style={styles.signInCard}>
              <ThemedText type="subtitle">{selectedAudience} sign-in</ThemedText>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="Work email"
                placeholderTextColor="#60646C"
                style={styles.input}
                value={email}
              />
              {codeRequested && (
                <TextInput
                  autoComplete="one-time-code"
                  keyboardType="number-pad"
                  maxLength={6}
                  onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit email code"
                  placeholderTextColor="#60646C"
                  style={styles.input}
                  value={code}
                />
              )}
              {message ? <ThemedText type="small">{message}</ThemedText> : null}
              {error ? <ThemedText type="small" themeColor="textSecondary">{error}</ThemedText> : null}
              <Pressable
                disabled={busy || !email.trim() || (codeRequested && code.length !== 6)}
                onPress={codeRequested ? verifyCode : requestCode}
                style={({ pressed }) => [
                  styles.signInButton,
                  busy && styles.disabled,
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="subtitle" style={styles.signInText}>
                  {busy ? 'Please wait…' : codeRequested ? 'Verify and sign in' : 'Send verification code'}
                </ThemedText>
              </Pressable>
            </ThemedView>
          )}
          {selectedAudience && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSelectedAudience(null);
                setCode('');
                setCodeRequested(false);
                setMessage('');
                setError('');
              }}
              style={styles.changeRoleButton}>
              <ThemedText type="small" themeColor="textSecondary">
                Choose a different role
              </ThemedText>
            </Pressable>
          )}
          <ThemedText type="small" themeColor="textSecondary" style={styles.queueHelp}>
            Queue admins sign in on the web frontend. This app does not provide queue screens.
          </ThemedText>
        </ScrollView>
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
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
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
  changeRoleButton: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
  signInCard: {
    width: '100%',
    alignSelf: 'stretch',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: '#60646C',
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  signInButton: {
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.four,
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.three,
  },
  disabled: {
    opacity: 0.5,
  },
  signInText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  queueHelp: {
    textAlign: 'center',
    paddingHorizontal: Spacing.three,
  },
});
