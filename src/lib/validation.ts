export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Checks that text contains real language characters and is not pure symbol gibberish
 * (like "%^%&^%&*%&*^%") or single-character repetition spam.
 */
export function validateMeaningfulText(
  raw: string,
  opts?: { minChars?: number; maxChars?: number; label?: string },
): ValidationResult {
  const minChars = opts?.minChars ?? 2;
  const maxChars = opts?.maxChars ?? 8000;
  const label = opts?.label ?? 'Input';
  const clean = (raw || '').trim();

  if (!clean) {
    return { valid: false, error: `${label} cannot be empty.` };
  }
  if (/^[@/\s]+$/.test(clean)) {
    return {
      valid: false,
      error: 'Type your message or pick a command or workspace first.',
    };
  }

  const noSpace = clean.replace(/\s+/g, '');
  if (!/[\p{L}\p{N}]/u.test(noSpace)) {
    return {
      valid: false,
      error: `${label} needs real words or numbers — avoid symbols only.`,
    };
  }

  if (clean.length < minChars) {
    return {
      valid: false,
      error: `${label} should be at least ${minChars} characters.`,
    };
  }
  if (clean.length > maxChars) {
    return {
      valid: false,
      error: `${label} is too long (max ${maxChars} characters).`,
    };
  }

  const alnumMatches = noSpace.match(/[\p{L}\p{N}]/gu) || [];
  if (noSpace.length >= 6 && alnumMatches.length / noSpace.length < 0.3) {
    return {
      valid: false,
      error: `${label} looks like random symbols. Please enter readable words.`,
    };
  }

  if (noSpace.length >= 6 && /^(.)\1+$/u.test(noSpace)) {
    return {
      valid: false,
      error: `Please enter a meaningful ${label.toLowerCase()}.`,
    };
  }

  return { valid: true };
}

export function validateEmail(raw: string): ValidationResult {
  const clean = (raw || '').trim().toLowerCase();
  if (!clean) {
    return { valid: false, error: 'Email address is required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    return { valid: false, error: 'Enter a valid email address (e.g. you@domain.com).' };
  }
  return { valid: true };
}

export function validatePassword(raw: string, isSignup: boolean): ValidationResult {
  if (!raw) {
    return { valid: false, error: 'Password is required.' };
  }
  if (isSignup && raw.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }
  return { valid: true };
}

export function validatePersonName(raw: string): ValidationResult {
  const clean = (raw || '').trim();
  if (!clean) {
    return { valid: false, error: 'Full name is required.' };
  }
  if (clean.length < 2 || !/[\p{L}]/u.test(clean)) {
    return { valid: false, error: 'Enter your name (at least 2 letters).' };
  }
  return { valid: true };
}

export function validatePhoneOptional(raw: string): ValidationResult {
  const clean = (raw || '').trim();
  if (!clean) return { valid: true };
  if (!/^[+\d\s().-]{7,20}$/.test(clean) || (clean.match(/\d/g) || []).length < 7) {
    return { valid: false, error: 'Enter a valid phone number (7–20 digits).' };
  }
  return { valid: true };
}

export function validateUrlOptional(raw: string): ValidationResult {
  const clean = (raw || '').trim();
  if (!clean) return { valid: true };
  try {
    const withScheme = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    const u = new URL(withScheme);
    if (!u.hostname.includes('.')) {
      return { valid: false, error: 'Enter a valid website or profile URL.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'Enter a valid URL (e.g. https://linkedin.com/in/you).' };
  }
}
