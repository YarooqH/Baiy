import { Text, View } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { getLocales } from 'expo-localization';
import { Link, Stack } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import { Debt, useDebts } from '../context/DebtContext';
import { useThemeColors } from '../context/ThemeColorsContext';
import { useThemeSettings } from '../context/ThemeContext';
import { formatCurrency } from '../utils/currency';

export default function DashboardScreen() {
  const { debts, getDebtBalance } = useDebts();
  const { themeMode, setThemeMode, activeScheme } = useThemeSettings();
  const colors = useThemeColors();

  const cycleTheme = () => {
    if (themeMode === 'system') setThemeMode('light');
    else if (themeMode === 'light') setThemeMode('dark');
    else setThemeMode('system');
  };

  const totalOwedToMe = debts.reduce((acc, d) => {
    const bal = getDebtBalance(d);
    return bal > 0 ? acc + bal : acc;
  }, 0);

  const totalIOwe = debts.reduce((acc, d) => {
    const bal = getDebtBalance(d);
    return bal < 0 ? acc + Math.abs(bal) : acc;
  }, 0);

  const renderItem = ({ item }: { item: Debt }) => {
    const balance = getDebtBalance(item);
    const isSettled = balance === 0;
    const isOwedToMe = balance > 0;

    // In dark mode, cards should be transparent or very subtle
    const cardBackgroundColor = colors.surface;
    const amountColor = isSettled ? colors.outline : (isOwedToMe ? colors.primary : colors.error);
    const avatarBg = isOwedToMe ? colors.primaryContainer : colors.errorContainer;
    const avatarText = isOwedToMe ? colors.onPrimaryContainer : colors.onErrorContainer;

    return (
      <Link href={`/debt/${item.id}`} asChild>
        <Pressable style={[styles.card]}>
          <View style={[styles.cardContent, {
            backgroundColor: cardBackgroundColor,
            ...(activeScheme === 'dark' && styles.cardDarkMode)
          }]}>
             <View style={[styles.cardLeft, { backgroundColor: 'transparent' }]}>
                <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
                  <Text style={[styles.avatarText, { color: avatarText }]}>
                    {item.personName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={[styles.cardInfo, { backgroundColor: 'transparent' }]}>
                  <Text style={[styles.personName, { color: colors.onSurface }]}>{item.personName}</Text>
                  <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
                    {isSettled ? 'Settled' : (isOwedToMe ? 'Owes you' : 'You owe')}
                  </Text>
                </View>
             </View>
             <View style={[styles.amountContainer, { backgroundColor: 'transparent' }]}>
                <Text
                  style={[styles.amount, { color: amountColor }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                   {formatCurrency(Math.abs(balance))}
                </Text>
             </View>
          </View>
        </Pressable>
      </Link>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerTitle: 'My Debts',
          headerRight: () => (
            <Link href="/add-debt" asChild>
              <Pressable style={({ pressed }) => [
                styles.headerButton,
                { opacity: pressed ? 0.6 : 1 }
              ]}>
                <FontAwesome name="plus" size={24} color={colors.primary} />
              </Pressable>
            </Link>
          ),
        }}
      />

      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, { backgroundColor: colors.primaryContainer }]}>
          <FontAwesome name="arrow-down" size={20} color={colors.onPrimaryContainer} style={styles.summaryIcon} />
          <View style={[styles.summaryTextContainer, { backgroundColor: colors.primaryContainer }]}>
            <Text style={[styles.summaryLabel, { color: colors.onPrimaryContainer }]}>Owed to you</Text>
            <Text
              style={[styles.summaryValue, { color: colors.onPrimaryContainer }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {formatCurrency(totalOwedToMe)}
            </Text>
          </View>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.errorContainer }]}>
          <FontAwesome name="arrow-up" size={20} color={colors.onErrorContainer} style={styles.summaryIcon} />
          <View style={[styles.summaryTextContainer, { backgroundColor: colors.errorContainer }]}>
            <Text style={[styles.summaryLabel, { color: colors.onErrorContainer }]}>You owe</Text>
            <Text
              style={[styles.summaryValue, { color: colors.onErrorContainer }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {formatCurrency(totalIOwe)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Debts</Text>

          <View style={styles.headerActions}>
              <Text style={[styles.currencyBadge, { color: colors.outline }]}>
                  {getLocales()[0]?.currencyCode ?? 'PKR'}
              </Text>

              <Pressable
                onPress={cycleTheme}
                style={({ pressed }) => [
                  styles.themeButton,
                  { backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surfaceVariant },
                  pressed && { opacity: 0.7 }
                ]}
              >
                  <FontAwesome
                      name={themeMode === 'light' ? 'sun-o' : (themeMode === 'dark' ? 'moon-o' : 'mobile')}
                      size={18}
                      color={colors.onSurface}
                  />
              </Pressable>
          </View>
      </View>

      <FlatList
        data={debts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[styles.listContent, { backgroundColor: colors.secondaryContainer }]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <FontAwesome name="inbox" size={64} color={colors.outline} style={styles.emptyIcon} />
            <Text style={[styles.emptyText, { color: colors.outline }]}>No debts yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.onSurfaceVariant }]}>Tap + to add your first debt</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerButton: {
    marginRight: 16,
    padding: 8,
    borderRadius: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
  },
  summaryCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    gap: 12,
  },
  summaryIcon: {
    opacity: 0.8,
  },
  summaryTextContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
    opacity: 0.8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    // marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currencyBadge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'transparent',
    opacity: 0.6,
  },
  themeButton: {
    padding: 8,
    borderRadius: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    // paddingBottom: 32,
    flex: 1,
    paddingVertical: 16,
  },
  card: {
    marginBottom: 12,
  },
  cardContent: {
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardDarkMode: {
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
  },
  cardInfo: {
    flex: 1,
  },
  personName: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  amountContainer: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  amount: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyIcon: {
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 15,
    opacity: 0.7,
  },
});
