import { CareerBreakInput } from '../types';
import { validateDateRange } from './dateUtils';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!EMAIL_RE.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password: string, requireStrong = false): string | null {
  if (!password) return 'Please enter your password.';
  if (requireStrong && password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  return null;
}

export interface CareerBreakValidationErrors {
  title?: string;
  dates?: string;
  customCategoryLabel?: string;
}

export function validateCareerBreakInput(
  input: CareerBreakInput,
): CareerBreakValidationErrors {
  const errors: CareerBreakValidationErrors = {};
  if (!input.title.trim()) {
    errors.title = 'Add a short label to identify this period on your timeline.';
  } else if (input.title.trim().length > 120) {
    errors.title = 'Keep the title under 120 characters.';
  }

  const dateError = validateDateRange(input.startDate, input.endDate, input.isOngoing);
  if (dateError) {
    errors.dates = dateError;
  }

  if (input.customCategoryLabel.trim().length > 80) {
    errors.customCategoryLabel = 'Keep your custom label under 80 characters.';
  }

  return errors;
}

export function parseActivitiesList(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
