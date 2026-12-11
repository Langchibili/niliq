export type QueueRequirementInput = {
  text: string;
  order?: number;
};

export type QueueValidation =
  | { valid: true; title: string; requirements: Array<{ text: string; order: number }> }
  | { valid: false; message: string };

export function validateQueuePayload(
  titleInput: unknown,
  requirementsInput: unknown,
): QueueValidation {
  if (typeof titleInput !== 'string') {
    return { valid: false, message: 'Queue title is required' };
  }
  const title = titleInput.trim();
  if (title.length < 3 || title.length > 120) {
    return { valid: false, message: 'Queue title must be 3-120 characters' };
  }

  if (requirementsInput === undefined || requirementsInput === null) {
    return { valid: true, title, requirements: [] };
  }
  if (!Array.isArray(requirementsInput)) {
    return { valid: false, message: 'Requirements must be an array' };
  }
  if (requirementsInput.length > 20) {
    return { valid: false, message: 'At most 20 queue requirements are allowed' };
  }

  const seen = new Set<string>();
  const requirements: Array<{ text: string; order: number }> = [];
  for (let index = 0; index < requirementsInput.length; index += 1) {
    const item = requirementsInput[index] as Partial<QueueRequirementInput> | null;
    if (!item || typeof item.text !== 'string') {
      return { valid: false, message: `Requirement ${index + 1} must have text` };
    }
    const text = item.text.trim();
    if (text.length < 1 || text.length > 100) {
      return { valid: false, message: `Requirement ${index + 1} must be 1-100 characters` };
    }
    const normalized = text.toLocaleLowerCase();
    if (seen.has(normalized)) {
      return { valid: false, message: 'Queue requirements must not contain duplicates' };
    }
    seen.add(normalized);
    requirements.push({ text, order: index });
  }

  return { valid: true, title, requirements };
}
