export const SESSION_STORAGE_KEY = "niliq.web.session";

export function unwrapData(payload) {
  if (
    payload &&
    typeof payload === "object" &&
    Object.prototype.hasOwnProperty.call(payload, "data")
  ) {
    return payload.data;
  }
  return payload;
}

export function accountRoles(user) {
  const roles = new Set(
    Array.isArray(user?.roles) ? user.roles.filter((role) => typeof role === "string") : [],
  );
  if (typeof user?.accountType === "string") {
    roles.add(user.accountType);
  }
  return [...roles];
}

export function choosePostSignInPath(user, signInMode) {
  if (signInMode === "queueAdmin") return "/queues";
  const roles = accountRoles(user);
  const canSeeAttendance = roles.some((role) => ["lecturer", "appAdmin"].includes(role));
  const canManageQueues = roles.some((role) => ["queueAdmin", "appAdmin"].includes(role));
  if (canSeeAttendance && canManageQueues) return "/portal";
  if (canManageQueues) return "/queues";
  if (canSeeAttendance) return "/attendance";
  if (roles.some((role) => ["universityAdmin", "branchAdmin"].includes(role))) return "/settings";
  return "/portal";
}

export function accountScopeDocumentIds(user) {
  const relationDocumentId = (value) =>
    typeof value === "string"
      ? value
      : value?.documentId
        ? String(value.documentId)
        : value?.id !== undefined
          ? String(value.id)
          : "";
  return {
    universityDocumentId:
      typeof user?.universityDocumentId === "string"
        ? user.universityDocumentId
        : relationDocumentId(user?.university),
    branchDocumentId:
      typeof user?.branchDocumentId === "string"
        ? user.branchDocumentId
        : relationDocumentId(user?.branch),
  };
}

export function normalizeQueueEntries(payload) {
  const unwrapped = unwrapData(payload);
  const rows =
    Array.isArray(unwrapped)
      ? unwrapped
      : Array.isArray(unwrapped?.entries)
        ? unwrapped.entries
        : Array.isArray(payload?.entries)
          ? payload.entries
          : [];
  return rows
    .map((row) => ({ ...row, ...(row?.attributes ?? {}) }))
    .map((row) => {
      const student =
        row.student ??
        row.queueEntryStudent ??
        row.studentUser ??
        {};
      const studentData = student?.data ?? student;
      const studentAttributes = studentData?.attributes ?? {};
      return {
        documentId: row.documentId ?? studentData?.documentId,
        position: typeof row.queueEntryPosition === "number"
          ? row.queueEntryPosition
          : typeof row.position === "number"
            ? row.position
            : undefined,
        state: row.queueEntryState ?? row.state,
        joinedAt: row.queueEntryJoinedAt ?? row.joinedAt,
        calledAt: row.queueEntryCalledAt ?? row.calledAt,
        studentName:
          typeof row.studentName === "string"
            ? row.studentName
            : typeof row.fullName === "string"
              ? row.fullName
              : typeof studentAttributes.studentFullName === "string"
                ? studentAttributes.studentFullName
                : typeof studentData?.studentFullName === "string"
                  ? studentData.studentFullName
                  : undefined,
        studentNumber:
          typeof row.studentNumber === "string"
            ? row.studentNumber
            : typeof studentAttributes.studentNumber === "string"
              ? studentAttributes.studentNumber
              : typeof studentData?.studentNumber === "string"
                ? studentData.studentNumber
                : undefined,
      };
    })
    .filter((row) => row.state === "waiting" || row.state === "called")
    .filter((row) => typeof row.documentId === "string" || typeof row.position === "number")
    .sort((left, right) => {
      if (left.state === "called" && right.state !== "called") return -1;
      if (right.state === "called" && left.state !== "called") return 1;
      if (typeof left.position === "number" && typeof right.position === "number") {
        return left.position - right.position;
      }
      if (typeof left.position === "number") return -1;
      if (typeof right.position === "number") return 1;
      return 0;
    });
}

export function queueRequirements(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item : item?.text))
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function validateQueueDraft(title, requirements) {
  const normalizedTitle = title.trim();
  if (normalizedTitle.length < 3 || normalizedTitle.length > 120) {
    return "Enter a title between 3 and 120 characters.";
  }
  if (requirements.length > 20) {
    return "Add no more than 20 requirements.";
  }

  const normalizedRequirements = [];
  for (const requirement of requirements) {
    if (typeof requirement !== "string") {
      return "Each requirement must be plain text between 1 and 100 characters.";
    }
    const item = requirement.trim();
    if (item.length < 1 || item.length > 100) {
      return "Each requirement must be between 1 and 100 characters.";
    }
    if (normalizedRequirements.some((existing) => existing.toLowerCase() === item.toLowerCase())) {
      return "Remove duplicate requirements before saving.";
    }
    normalizedRequirements.push(item);
  }
  return null;
}
