/** Formatting helpers used across the UI. */

export function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(isoString: string): string {
  return `${formatDate(isoString)} at ${formatTime(isoString)}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

const CATEGORY_ICONS: Record<string, string> = {
  concert: '🎵',
  conference: '🎤',
  sports: '⚽',
  theatre: '🎭',
};

export function categoryIcon(category: string): string {
  return CATEGORY_ICONS[category.toLowerCase()] ?? '🎟️';
}

/**
 * Returns a Tailwind gradient string for use in `bg-gradient-to-br {value}`.
 * e.g. "from-purple-500 to-violet-700"
 */
const CATEGORY_GRADIENTS: Record<string, string> = {
  concert:    'from-purple-500 to-violet-700',
  conference: 'from-blue-500 to-cyan-700',
  sports:     'from-emerald-500 to-green-700',
  theatre:    'from-amber-500 to-orange-600',
};

export function categoryColor(category: string): string {
  return CATEGORY_GRADIENTS[category.toLowerCase()] ?? 'from-indigo-500 to-violet-700';
}
