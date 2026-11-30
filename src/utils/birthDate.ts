import { onlyDigits } from './formatZipCode';

export function maskBirthDate(text: string): string {
  const formattedIsoDate = formatBirthDate(text.trim());
  if (formattedIsoDate) return formattedIsoDate;

  const digits = onlyDigits(text).slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

export function formatBirthDate(isoDate?: string | null): string {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? '');
  return date ? `${date[3]}/${date[2]}/${date[1]}` : '';
}

export function parseBirthDate(text: string): string | null {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!parts) return null;

  const [, day, month, year] = parts;
  const isoDate = `${year}-${month}-${day}`;
  const date = new Date(`${isoDate}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === isoDate
    ? isoDate
    : null;
}
