/**Formatting helpers used across the UI. */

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
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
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

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-purple-100 text-purple-700',
  conference: 'bg-blue-100 text-blue-700',
  sports: 'bg-green-100 text-green-700',
  theatre: 'bg-amber-100 text-amber-700',
};

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category.toLowerCase()] ?? 'bg-gray-100 text-gray-700';
}
