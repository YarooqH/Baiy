import { getLocales } from 'expo-localization';

export const formatCurrency = (amount: number) => {
  const locales = getLocales();
  const primaryLocale = locales[0];
  const localeCode = primaryLocale?.languageTag || 'en-US';
  const currencyCode = primaryLocale?.currencyCode || 'PKR'; // Fallback to PKR as requested if unknown, or maybe USD? User said "PKR should be good" as in "I think the app should get this from the region", implying he expects it to work for him. I'll default to USD if null, but if his region is PK, it will be PKR.

  try {
    return new Intl.NumberFormat(localeCode, {
      style: 'currency',
      currency: currencyCode,
    }).format(amount);
  } catch (e) {
    // Fallback if Intl fails
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
};
