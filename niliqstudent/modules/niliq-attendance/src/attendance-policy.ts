export const MIN_FACE_THRESHOLD = 85;

export type CheckInPayload = {
  sessionId: string;
  studentId: string;
  deviceId: string;
  bluetoothToken: string;
  latitude: number;
  longitude: number;
  faceScore: number;
  timestamp: number;
};

export function distanceMeters(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number,
): number {
  const earthRadiusMeters = 6_371_000;
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(latitudeB - latitudeA);
  const longitudeDelta = radians(longitudeB - longitudeA);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(latitudeA)) *
      Math.cos(radians(latitudeB)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadiusMeters * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isInsideGeofence(
  latitude: number,
  longitude: number,
  centerLatitude: number,
  centerLongitude: number,
  radiusMeters: number,
): boolean {
  if (![latitude, longitude, centerLatitude, centerLongitude, radiusMeters].every(Number.isFinite)) {
    return false;
  }
  return radiusMeters > 0 &&
    distanceMeters(latitude, longitude, centerLatitude, centerLongitude) <= radiusMeters;
}

export function effectiveFaceThreshold(serverThreshold: number): number {
  if (!Number.isFinite(serverThreshold)) return MIN_FACE_THRESHOLD;
  return Math.max(MIN_FACE_THRESHOLD, Math.min(100, serverThreshold));
}

export function canonicalJson(value: CheckInPayload): string {
  return JSON.stringify(value, Object.keys(value).sort());
}

export function cosineSimilarityLeft(left: number[], right: number[]): number | null {
  if (left.length === 0 || left.length !== right.length) return null;
  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftValue = left[index];
    const rightValue = right[index];
    dot += leftValue * rightValue;
    leftMagnitude += leftValue * leftValue;
    rightMagnitude += rightValue * rightValue;
  }
  if (leftMagnitude === 0 || rightMagnitude === 0) return null;
  return dot / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

export function facePassesSimilarity(
  left: number[],
  right: number[],
  threshold = MIN_FACE_THRESHOLD,
): boolean {
  const similarity = cosineSimilarityLeft(left, right);
  if (similarity === null) return false;
  return similarity * 100 >= effectiveFaceThreshold(threshold);
}

export function validateCheckInPayload(value: CheckInPayload): void {
  if (!value.sessionId.trim() || !value.studentId.trim() || !value.deviceId.trim()) {
    throw new Error("sessionId, studentId and deviceId are required");
  }
  if (!value.bluetoothToken.trim()) throw new Error("bluetoothToken is required");
  if (!Number.isFinite(value.latitude) || !Number.isFinite(value.longitude)) {
    throw new Error("latitude and longitude must be finite");
  }
  if (!Number.isFinite(value.faceScore) || value.faceScore < 0 || value.faceScore > 100) {
    throw new Error("faceScore must be between 0 and 100");
  }
  if (!Number.isFinite(value.timestamp) || value.timestamp <= 0) {
    throw new Error("timestamp must be a positive finite number");
  }
}

export function assertPeerCheckInOnline(isOnline: boolean): void {
  if (!isOnline) throw new Error("Borrowed-phone check-in requires an online connection");
}

export class GuestTemplateMemory {
  private templateBase64: string | null = null;

  set(templateBase64: string): void {
    if (!templateBase64.trim()) throw new Error("Guest template is required");
    this.templateBase64 = templateBase64;
  }

  get(): string | null {
    return this.templateBase64;
  }

  clear(): void {
    this.templateBase64 = null;
  }
}

export type StudentPolicy = {
  allowAttendanceTaking: boolean;
  allowQueueManagement: boolean;
  takeAttendanceWithoutGeofencingVenue: boolean;
  takeAttendanceWithoutBluetooth: boolean;
  takeAttendanceWithoutImageRecognition: boolean;
};

export type AttendanceCheck = "gps" | "bluetooth" | "face";

export function parseStudentPolicy(
  value: unknown,
  fallback: StudentPolicy,
): StudentPolicy {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fallback;
  const record = value as Record<string, unknown>;
  const booleanValue = (key: keyof StudentPolicy): boolean =>
    typeof record[key] === "boolean" ? record[key] : fallback[key];
  return {
    allowAttendanceTaking: booleanValue("allowAttendanceTaking"),
    allowQueueManagement: booleanValue("allowQueueManagement"),
    takeAttendanceWithoutGeofencingVenue: booleanValue("takeAttendanceWithoutGeofencingVenue"),
    takeAttendanceWithoutBluetooth: booleanValue("takeAttendanceWithoutBluetooth"),
    takeAttendanceWithoutImageRecognition: booleanValue("takeAttendanceWithoutImageRecognition"),
  };
}

export function homeAreasForPolicy(policy: StudentPolicy): Array<"attendance" | "queues"> {
  const areas: Array<"attendance" | "queues"> = [];
  if (policy.allowAttendanceTaking) areas.push("attendance");
  if (policy.allowQueueManagement) areas.push("queues");
  return areas;
}

export function requiredAttendanceChecks(
  policy: StudentPolicy,
  peerGuest = false,
): AttendanceCheck[] {
  const checks: AttendanceCheck[] = [];
  if (!policy.takeAttendanceWithoutGeofencingVenue) checks.push("gps");
  if (!policy.takeAttendanceWithoutBluetooth) checks.push("bluetooth");
  if (peerGuest || !policy.takeAttendanceWithoutImageRecognition) checks.push("face");
  return [...new Set(checks)].sort((left, right) => {
    const order: Record<AttendanceCheck, number> = { gps: 0, bluetooth: 1, face: 2 };
    return order[left] - order[right];
  });
}

export function mergeOfflineCheckIns<T extends { id: string }>(
  queued: T[],
  syncedIds: ReadonlySet<string>,
): T[] {
  return queued.filter((item) => !syncedIds.has(item.id));
}

export function normalizeQueueRequirements(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => typeof item === "string" ? item : (item as { text?: unknown })?.text)
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item, index, items) =>
      item.length > 0 &&
      item.length <= 100 &&
      items.findIndex((candidate) => candidate.toLowerCase() === item.toLowerCase()) === index,
    )
    .slice(0, 20);
}

export function validateEnrollmentProfile(input: {
  studentId: string;
  email: string;
  consent: boolean;
  faceTemplateCaptured: boolean;
  signatureCaptured: boolean;
}): string | null {
  if (!input.studentId.trim()) return "Enter your student ID.";
  if (!input.email.trim() || !input.email.includes("@")) return "Enter a valid email address.";
  if (!input.consent) return "Consent is required before face capture.";
  if (!input.faceTemplateCaptured) return "Finish face capture before creating the attendance profile.";
  if (!input.signatureCaptured) return "Capture your signature before continuing.";
  return null;
}

export function validateAbsenceReason(reason: string): string | null {
  const normalized = reason.trim();
  if (!normalized) return "Enter an absence reason.";
  if (normalized.length > 500) return "Keep the absence reason to 500 characters or fewer.";
  return null;
}
