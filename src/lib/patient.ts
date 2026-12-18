export const MAX_NAME_LENGTH = 100;

/** Returns the tidied name, or null if it is empty or too long. */
export function parseName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, " ");
  // Count characters the way Postgres does, not UTF-16 units.
  const length = Array.from(name).length;
  return length >= 1 && length <= MAX_NAME_LENGTH ? name : null;
}

/** Returns an Indian mobile number as +91XXXXXXXXXX, or null if it is not one. */
export function parsePhone(input: string): string | null {
  const match = input.replace(/[\s()-]/g, "").match(/^(?:\+91|91|0)?([6-9][0-9]{9})$/);
  return match ? `+91${match[1]}` : null;
}
