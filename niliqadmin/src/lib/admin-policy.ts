export type AdminAudience = "Lecturer" | "App admin";

export type AttendancePolicySnapshot = {
  allowAttendanceTaking: boolean;
  takeAttendanceWithoutGeofencingVenue: boolean;
  takeAttendanceWithoutBluetooth: boolean;
  takeAttendanceWithoutImageRecognition: boolean;
};

export function adminAudienceChoices(): AdminAudience[] {
  return ["Lecturer", "App admin"];
}

export function isAdminAudience(value: unknown): value is AdminAudience {
  return value === "Lecturer" || value === "App admin";
}

export function attendanceStartBlockedReason(
  policy: AttendancePolicySnapshot,
): string | null {
  if (!policy.allowAttendanceTaking) {
    return "Attendance taking is disabled for this branch.";
  }
  return null;
}

export function shouldAdvertiseBluetooth(
  policy: AttendancePolicySnapshot,
): boolean {
  return (
    policy.allowAttendanceTaking &&
    policy.takeAttendanceWithoutBluetooth !== true
  );
}

export function strictnessWarning(key: keyof AttendancePolicySnapshot): string {
  if (key === "allowAttendanceTaking") {
    return "Turning attendance taking off stops new sessions from being started.";
  }
  if (key === "takeAttendanceWithoutGeofencingVenue") {
    return "When on, students will no longer be checked by campus or room location.";
  }
  if (key === "takeAttendanceWithoutBluetooth") {
    return "When on, students will no longer be checked by Bluetooth proximity.";
  }
  if (key === "takeAttendanceWithoutImageRecognition") {
    return "When on, students will no longer be checked by face recognition.";
  }
  return "This change applies to attendance sessions started afterwards.";
}

export function strictnessScopeAllowed(
  role: "appAdmin" | "universityAdmin" | "branchAdmin",
  targetLevel: "university" | "branch",
  ownUniversityId: string | undefined,
  ownBranchId: string | undefined,
  targetUniversityId: string,
  targetBranchId?: string,
): boolean {
  if (role === "appAdmin") return true;
  if (role === "universityAdmin" && targetLevel === "university") {
    return Boolean(ownUniversityId && ownUniversityId === targetUniversityId);
  }
  if (role === "universityAdmin" && targetLevel === "branch") {
    return Boolean(ownUniversityId && ownUniversityId === targetUniversityId);
  }
  if (role === "branchAdmin" && targetLevel === "branch") {
    return Boolean(
      ownBranchId &&
      ownBranchId === targetBranchId &&
      ownUniversityId &&
      ownUniversityId === targetUniversityId,
    );
  }
  return false;
}

export type RebindRequest = {
  userId: string;
  bindingId: string;
  approval?: "pending" | "approved" | "rejected";
};

export function rebindApprovalAllowed(
  role: "appAdmin" | "universityAdmin" | "branchAdmin" | "lecturer",
): boolean {
  return role === "appAdmin";
}

export function rebindAuditPayload(request: RebindRequest) {
  return {
    action: "device.rebind.approved",
    scope: "student",
    scopeId: request.userId,
    oldBindingId: request.bindingId,
    newBindingId: request.bindingId,
    keyMaterialIncluded: false,
  };
}

export function courseEditAllowed(role: "appAdmin" | "lecturer" | "universityAdmin" | "branchAdmin"): boolean {
  return role === "appAdmin";
}

export type EffectiveStrictness = {
  value: boolean;
  sourceLevel: "platform" | "country" | "university" | "branch";
};

export function normalizeEffectiveStrictness(
  value: unknown,
  key: string,
): EffectiveStrictness {
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.value === "boolean") {
      const level = record.sourceLevel ?? record.level;
      return {
        value: record.value,
        sourceLevel:
          level === "country" || level === "university" || level === "branch"
            ? level
            : "platform",
      };
    }
  }
  if (typeof value === "boolean") return { value, sourceLevel: "platform" };
  return { value: key === "allowQueueManagement" ? true : false, sourceLevel: "platform" };
}

export function geofencePolygonValid(coordinates: unknown): boolean {
  if (!Array.isArray(coordinates) || coordinates.length < 3) return false;
  return coordinates.every((point) =>
    Array.isArray(point) &&
    point.length >= 2 &&
    Number.isFinite(point[0]) &&
    Number.isFinite(point[1]),
  );
}
