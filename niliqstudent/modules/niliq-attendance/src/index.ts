import { requireNativeModule } from "expo-modules-core";

export type BluetoothScanResult = {
  sessionToken: string;
  rssi: number;
  address: string;
};

export type GeofenceResult = {
  inGeofence: boolean;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

export type FaceResult = {
  pass: boolean;
  score: number;
  livenessPass: boolean;
};

export type SignedCheckInPayload = {
  keyId: string;
  payloadJson: string;
  signatureBase64: string;
};

export type IntegrityResult = {
  mockLocationEnabled: boolean;
  developerOptionsEnabled: boolean;
};

type NiliqAttendanceNative = {
  startBleScan(sessionToken: string): Promise<void>;
  stopBleScan(): Promise<void>;
  scanOnce(): Promise<BluetoothScanResult | null>;
  startGeofence(latitude: number, longitude: number, radiusMeters: number): Promise<void>;
  stopGeofence(): Promise<void>;
  getGeofenceStatus(): Promise<GeofenceResult>;
  evaluateFace(frameBase64: string, templateBase64: string, threshold: number): Promise<FaceResult>;
  setOwnFaceTemplate(templateBase64: string): Promise<void>;
  getOwnFaceTemplate(): Promise<string | null>;
  clearOwnFaceTemplate(): Promise<void>;
  setGuestTemplate(templateBase64: string): Promise<void>;
  clearGuestTemplate(): Promise<void>;
  getIntegrityStatus(): Promise<IntegrityResult>;
  getDeviceKeyId(): Promise<string>;
  signCheckInPayload(payloadJson: string): Promise<SignedCheckInPayload>;
};

const nativeModule = requireNativeModule<NiliqAttendanceNative>("NiliqAttendance");

export function startBleScan(sessionToken: string): Promise<void> {
  if (!sessionToken.trim()) throw new Error("sessionToken is required");
  return nativeModule.startBleScan(sessionToken);
}

export function stopBleScan(): Promise<void> {
  return nativeModule.stopBleScan();
}

export function scanOnce(): Promise<BluetoothScanResult | null> {
  return nativeModule.scanOnce();
}

export function startGeofence(latitude: number, longitude: number, radiusMeters: number): Promise<void> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || radiusMeters <= 0) {
    throw new Error("Invalid geofence coordinates or radius");
  }
  return nativeModule.startGeofence(latitude, longitude, radiusMeters);
}

export function stopGeofence(): Promise<void> {
  return nativeModule.stopGeofence();
}

export function getGeofenceStatus(): Promise<GeofenceResult> {
  return nativeModule.getGeofenceStatus();
}

export function evaluateFace(frameBase64: string, templateBase64: string, threshold: number): Promise<FaceResult> {
  if (!frameBase64 || !templateBase64) throw new Error("Face frame and template are required");
  if (!Number.isFinite(threshold) || threshold < 85 || threshold > 100) {
    throw new Error("Face threshold must be between 85 and 100");
  }
  return nativeModule.evaluateFace(frameBase64, templateBase64, threshold);
}

export function setOwnFaceTemplate(templateBase64: string): Promise<void> {
  if (!templateBase64) throw new Error("Face template is required");
  return nativeModule.setOwnFaceTemplate(templateBase64);
}

export function getOwnFaceTemplate(): Promise<string | null> {
  return nativeModule.getOwnFaceTemplate();
}

export function clearOwnFaceTemplate(): Promise<void> {
  return nativeModule.clearOwnFaceTemplate();
}

export function setGuestTemplate(templateBase64: string): Promise<void> {
  if (!templateBase64) throw new Error("Guest face template is required");
  return nativeModule.setGuestTemplate(templateBase64);
}

export async function evaluateGuestFaceAndClear(
  templateBase64: string,
  frameBase64: string,
  threshold: number,
): Promise<FaceResult> {
  await setGuestTemplate(templateBase64);
  try {
    return await evaluateFace(frameBase64, templateBase64, threshold);
  } finally {
    await clearGuestTemplate();
  }
}

export function clearGuestTemplate(): Promise<void> {
  return nativeModule.clearGuestTemplate();
}

export function getIntegrityStatus(): Promise<IntegrityResult> {
  return nativeModule.getIntegrityStatus();
}

export function getDeviceKeyId(): Promise<string> {
  return nativeModule.getDeviceKeyId();
}

export function signCheckInPayload(payloadJson: string): Promise<SignedCheckInPayload> {
  if (!payloadJson.trim()) throw new Error("payloadJson is required");
  return nativeModule.signCheckInPayload(payloadJson);
}
