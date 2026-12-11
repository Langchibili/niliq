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
