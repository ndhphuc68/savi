export function formatVnd(amount: number, options?: { signed?: boolean }): string {
  const sign = amount < 0 ? '−' : options?.signed ? '+' : '';
  const groupedAmount = new Intl.NumberFormat('de-DE', {
    maximumFractionDigits: 0,
    useGrouping: true,
  }).format(Math.abs(amount));

  return `${sign}${groupedAmount} ₫`;
}
