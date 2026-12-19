import * as SecureStore from 'expo-secure-store';

import { studentApiUrl } from '@/constants/api';

const STUDENT_TOKEN_KEY = 'niliq.student.jwt';

type JsonRecord = Record<string, unknown>;

export class StudentApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'StudentApiError';
  }
}

export type StudentQueue = {
  documentId: string;
  title: string;
  date: string;
  requirements: string[];
};

export type QueuePosition = {
  position: number;
  state: string;
  queueLength: number;
  etaMinutes: number | null;
};

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function messageFrom(payload: unknown): string | undefined {
  if (!isRecord(payload) || !isRecord(payload.error)) return undefined;
  return typeof payload.error.message === 'string' ? payload.error.message : undefined;
}

async function request(
  path: string,
  options: { token?: string; method?: 'GET' | 'POST'; body?: JsonRecord } = {},
): Promise<unknown> {
  const headers: Record<string, string> = {};
  if (options.body) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const response = await fetch(studentApiUrl(path), {
    method: options.method ?? 'GET',
    headers,
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const text = await response.text();
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error('The backend returned an invalid response.');
    }
  }
  if (!response.ok) {
    throw new StudentApiError(
      messageFrom(payload) ?? `Request failed (${response.status}).`,
      response.status,
    );
  }
  return payload;
}

export async function requestStudentOtp(studentId: string, email: string): Promise<void> {
  await request('/auth-flow/request-otp', {
    method: 'POST',
    body: {
      purpose: 'student_login',
      identifier: email.trim().toLowerCase(),
      studentId: studentId.trim(),
    },
  });
}

export async function verifyStudentSignIn(
  studentId: string,
  email: string,
  code: string,
): Promise<void> {
  const payload = await request('/auth-flow/sign-in/student', {
    method: 'POST',
    body: {
      studentId: studentId.trim(),
      email: email.trim().toLowerCase(),
      code: code.trim(),
    },
  });
  if (!isRecord(payload) || !isRecord(payload.data) || typeof payload.data.jwt !== 'string') {
    throw new Error('The backend did not return a student session.');
  }
  await SecureStore.setItemAsync(STUDENT_TOKEN_KEY, payload.data.jwt);
}

export async function getStudentToken(): Promise<string | null> {
  return SecureStore.getItemAsync(STUDENT_TOKEN_KEY);
}

export async function getOpenStudentQueues(token: string): Promise<StudentQueue[]> {
  const payload = await request('/queues', { token });
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new Error('The backend returned an invalid queue list.');
  }
  return payload.data.flatMap((item): StudentQueue[] => {
    if (
      !isRecord(item) ||
      typeof item.documentId !== 'string' ||
      typeof item.queueTitle !== 'string' ||
      item.queueState !== 'open'
    ) {
      return [];
    }
    const requirements = Array.isArray(item.queueRequirements)
      ? item.queueRequirements.flatMap((requirement) =>
          isRecord(requirement) && typeof requirement.text === 'string'
            ? [requirement.text]
            : [],
        )
      : [];
    return [{
      documentId: item.documentId,
      title: item.queueTitle,
      date: typeof item.queueDate === 'string' ? item.queueDate : '',
      requirements,
    }];
  });
}

function parseQueuePosition(payload: unknown): QueuePosition {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new Error('The backend returned an invalid queue position.');
  }
  const data = payload.data;
  if (
    typeof data.position !== 'number' ||
    typeof data.state !== 'string' ||
    typeof data.queueLength !== 'number'
  ) {
    throw new Error('The backend returned an invalid queue position.');
  }
  return {
    position: data.position,
    state: data.state,
    queueLength: data.queueLength,
    etaMinutes: typeof data.etaMinutes === 'number' ? data.etaMinutes : null,
  };
}

export async function joinStudentQueue(
  token: string,
  queueDocumentId: string,
): Promise<QueuePosition> {
  const payload = await request(`/queues/${encodeURIComponent(queueDocumentId)}/join`, {
    method: 'POST',
    token,
  });
  return parseQueuePosition(payload);
}

export async function getStudentQueuePosition(
  token: string,
  queueDocumentId: string,
): Promise<QueuePosition> {
  const payload = await request(`/queues/${encodeURIComponent(queueDocumentId)}/position`, {
    token,
  });
  return parseQueuePosition(payload);
}
