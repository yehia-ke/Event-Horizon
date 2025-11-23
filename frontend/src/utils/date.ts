export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Format using the UTC components of the Date so local timezone offsets don't shift the displayed day
export function formatDateUTC(dateString: string): string {
  const d = new Date(dateString);
  const weekday = d.toLocaleString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = d.getUTCDate();
  const year = d.getUTCFullYear();
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  const hour12 = ((hour + 11) % 12) + 1;
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const minuteP = minute.toString().padStart(2, '0');
  return `${weekday}, ${month} ${day}, ${year} ${hour12}:${minuteP} ${ampm}`;
}

// Return an ISO yyyy-mm-dd date string using UTC components of the given input.
export function isoDateUTC(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const y = d.getUTCFullYear();
  const m = (d.getUTCMonth() + 1).toString().padStart(2, '0');
  const day = d.getUTCDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Return an ISO yyyy-mm-dd using LOCAL timezone components (avoids UTC day drift for date-only values)
export function isoDateLocal(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}