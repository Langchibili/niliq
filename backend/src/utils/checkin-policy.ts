export type CheckRequirements = {
  gps: boolean;
  bluetooth: boolean;
  face: boolean;
};

export type CheckResults = {
  gps: boolean;
  bluetooth: boolean;
  face: boolean;
};

type SettingsSnapshot = {
  allowAttendanceTaking: unknown;
  takeAttendanceWithoutGeofencingVenue: unknown;
  takeAttendanceWithoutBluetooth: unknown;
  takeAttendanceWithoutImageRecognition: unknown;
  faceSimilarityThresholdPercent: unknown;
};

type FaceResult = {
  passed: unknown;
  score: unknown;
  modelVersion: unknown;
  sessionId: unknown;
  bindingId: unknown;
};

type CheckinInput = {
  settings: SettingsSnapshot;
  isPeerCheckin?: boolean;
  gps?: { inGeofence: boolean; mockLocation: boolean };
  bluetoothTokenValid: boolean;
  faceResult?: FaceResult;
  sessionId: string;
  bindingId: string;
};

export type CheckinEvaluation =
  | { accepted: true; required: CheckRequirements; passed: CheckResults }
  | {
      accepted: false;
      errorCode:
        | 'ATTENDANCE_DISABLED'
        | 'INVALID_SETTINGS'
        | 'GPS_REQUIRED'
        | 'MOCK_LOCATION_DETECTED'
        | 'OUTSIDE_GEOFENCE'
        | 'BLUETOOTH_TOKEN_INVALID'
        | 'FACE_RESULT_REQUIRED'
        | 'FACE_CONTEXT_MISMATCH'
        | 'FACE_MODEL_VERSION_REQUIRED'
        | 'FACE_CHECK_FAILED'
        | 'FACE_SCORE_TOO_LOW';
      required: CheckRequirements;
      passed: CheckResults;
    };

function emptyResults(): CheckResults {
  return { gps: false, bluetooth: false, face: false };
}

export function hasPassedRequiredChecks(requiredValue: unknown, passedValue: unknown): boolean {
  if (!requiredValue || typeof requiredValue !== 'object' || Array.isArray(requiredValue)) {
    return false;
  }
  if (!passedValue || typeof passedValue !== 'object' || Array.isArray(passedValue)) {
    return false;
  }
  const required = requiredValue as Partial<CheckRequirements>;
  const passed = passedValue as Partial<CheckResults>;
  return (['gps', 'bluetooth', 'face'] as const).every((check) => {
    if (typeof required[check] !== 'boolean' || typeof passed[check] !== 'boolean') return false;
    return required[check] !== true || passed[check] === true;
  });
}

export function evaluateCheckin(input: CheckinInput): CheckinEvaluation {
  const required: CheckRequirements = {
    gps: input.settings.takeAttendanceWithoutGeofencingVenue === false,
    bluetooth: input.settings.takeAttendanceWithoutBluetooth === false,
    face: input.settings.takeAttendanceWithoutImageRecognition === false || input.isPeerCheckin === true,
  };
  const passed = emptyResults();

  if (
    typeof input.settings.allowAttendanceTaking !== 'boolean' ||
    typeof input.settings.takeAttendanceWithoutGeofencingVenue !== 'boolean' ||
    typeof input.settings.takeAttendanceWithoutBluetooth !== 'boolean' ||
    typeof input.settings.takeAttendanceWithoutImageRecognition !== 'boolean' ||
    typeof input.settings.faceSimilarityThresholdPercent !== 'number' ||
    !Number.isFinite(input.settings.faceSimilarityThresholdPercent) ||
    input.settings.faceSimilarityThresholdPercent < 85
  ) {
    return { accepted: false, errorCode: 'INVALID_SETTINGS', required, passed };
  }
  if (!input.settings.allowAttendanceTaking) {
    return { accepted: false, errorCode: 'ATTENDANCE_DISABLED', required, passed };
  }

  if (required.gps) {
    if (!input.gps) {
      return { accepted: false, errorCode: 'GPS_REQUIRED', required, passed };
    }
    if (input.gps.mockLocation) {
      return { accepted: false, errorCode: 'MOCK_LOCATION_DETECTED', required, passed };
    }
    if (!input.gps.inGeofence) {
      return { accepted: false, errorCode: 'OUTSIDE_GEOFENCE', required, passed };
    }
    passed.gps = true;
  }

  if (required.bluetooth) {
    if (!input.bluetoothTokenValid) {
      return { accepted: false, errorCode: 'BLUETOOTH_TOKEN_INVALID', required, passed };
    }
    passed.bluetooth = true;
  }

  if (required.face) {
    const faceResult = input.faceResult;
    if (!faceResult) {
      return { accepted: false, errorCode: 'FACE_RESULT_REQUIRED', required, passed };
    }
    if (
      faceResult.sessionId !== input.sessionId ||
      faceResult.bindingId !== input.bindingId
    ) {
      return { accepted: false, errorCode: 'FACE_CONTEXT_MISMATCH', required, passed };
    }
    if (
      typeof faceResult.modelVersion !== 'string' ||
      faceResult.modelVersion.trim() === '' ||
      faceResult.modelVersion.length > 128
    ) {
      return { accepted: false, errorCode: 'FACE_MODEL_VERSION_REQUIRED', required, passed };
    }
    if (faceResult.passed !== true) {
      return { accepted: false, errorCode: 'FACE_CHECK_FAILED', required, passed };
    }
    if (
      typeof faceResult.score !== 'number' ||
      !Number.isFinite(faceResult.score) ||
      faceResult.score < input.settings.faceSimilarityThresholdPercent ||
      faceResult.score > 100
    ) {
      return { accepted: false, errorCode: 'FACE_SCORE_TOO_LOW', required, passed };
    }
    passed.face = true;
  }

  return { accepted: true, required, passed };
}
