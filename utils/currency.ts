import { getLocales } from 'expo-localization';

export const formatCurrency = (amount: number) => {
  const locales = getLocales();
  const primaryLocale = locales[0];
  const currencyCode = 'PKR';

  // For very large numbers, use K/M notation
  if (amount >= 1000000) {
    return `Rs. ${(amount / 100000).toFixed(1)}M`;
  }
  if (amount >= 100000) {
    return `Rs. ${(amount / 1000).toFixed(1)}K`;
  }
  if (amount >= 10000) {
    return `Rs. ${(amount / 1000).toFixed(2)}K`;
  }

  // For regular amounts, use compact formatting
  try {
    const formatted = new Intl.NumberFormat('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

    return `Rs. ${formatted}`;
  } catch (e) {
    return `Rs. ${amount.toLocaleString('en-PK')}`;
  }
};
