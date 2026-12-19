import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { validateEnrollmentProfile } from '../../modules/niliq-attendance/src/attendance-policy';

const steps = ['Location', 'Student ID', 'Email OTP', 'Consent', 'Face template', 'Signature', 'Program', 'Courses'];

export default function EnrollmentScreen() {
  const [step, setStep] = useState(0);
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [faceCaptured, setFaceCaptured] = useState(false);
  const [signatureCaptured, setSignatureCaptured] = useState(false);
  const [message, setMessage] = useState('');

  function next() {
    const validation = validateEnrollmentProfile({
      studentId,
      email,
      consent,
      faceTemplateCaptured: faceCaptured,
      signatureCaptured,
    });
    if (
      (step === 1 && !studentId.trim()) ||
      (step === 2 && (!email.trim() || !email.includes('@'))) ||
      (step === 3 && !consent) ||
      (step === 4 && !faceCaptured) ||
      (step === 5 && !signatureCaptured)
    ) {
      setMessage(step === 4
        ? 'Lighting guidance: move to an evenly lit area and retry face capture.'
        : validation || 'Complete this step before continuing.');
      return;
    }
    setMessage('');
    if (step === steps.length - 1) {
      setMessage('Profile completion is pending the live enrollment transaction.');
      return;
    }
    setStep((current) => current + 1);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Set up attendance profile</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Step {step + 1} of {steps.length}: {steps[step]}
          </ThemedText>
          {step === 1 && (
            <TextInput value={studentId} onChangeText={setStudentId} placeholder="Student ID" style={styles.input} />
          )}
          {step === 2 && (
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              placeholder="School email"
              style={styles.input}
            />
          )}
          {step === 3 && (
            <Pressable onPress={() => setConsent((current) => !current)} style={styles.choice}>
              <ThemedText type="smallBold">{consent ? 'Consent accepted' : 'I consent to face-template capture'}</ThemedText>
            </Pressable>
          )}
          {step === 4 && (
            <Pressable onPress={() => setFaceCaptured(true)} style={styles.choice}>
              <ThemedText type="smallBold">{faceCaptured ? 'Face template captured' : 'Capture face template (no photo kept)'}</ThemedText>
            </Pressable>
          )}
          {step === 5 && (
            <Pressable onPress={() => setSignatureCaptured(true)} style={styles.choice}>
              <ThemedText type="smallBold">{signatureCaptured ? 'Signature captured' : 'Capture signature'}</ThemedText>
            </Pressable>
          )}
          {message ? <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText> : null}
          <Pressable onPress={next} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <ThemedText type="smallBold">{step === steps.length - 1 ? 'Finish profile' : 'Continue'}</ThemedText>
          </Pressable>
          <Pressable onPress={() => router.back()}>
            <ThemedText type="linkPrimary">Back</ThemedText>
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
  input: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, padding: Spacing.two, minHeight: 48 },
  choice: { borderWidth: 1, borderColor: '#60646C', borderRadius: 12, padding: Spacing.three },
  button: { borderRadius: 12, backgroundColor: '#208AEF', alignItems: 'center', padding: Spacing.two },
  pressed: { opacity: 0.7 },
});
