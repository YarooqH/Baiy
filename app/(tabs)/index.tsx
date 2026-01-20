import { StyleSheet, FlatList, TouchableOpacity, useColorScheme as useNativeColorScheme } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useDebts, Debt } from '../../context/DebtContext';
import { formatCurrency } from '../../utils/currency';
import { Link, useRouter } from 'expo-router';
import React from 'react';

export default function DashboardScreen() {
  const { debts, getDebtBalance } = useDebts();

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
    // Show settled debts? Maybe not in the main list to keep it minimal.
    // Use filters later if needed. For now show only active.
    // Actually, user might want to see history. But active is priority.
    // Let's show all for now, maybe dim settled ones.
    const isSettled = balance === 0;

    const isOwedToMe = balance > 0;
    const textColor = isSettled ? '#888' : (isOwedToMe ? '#2E7D32' : '#C62828');

    return (
      <Link href={`/debt/${item.id}`} asChild>
        <TouchableOpacity style={styles.card}>
          <View style={styles.cardContent}>
             <View style={{backgroundColor: 'transparent'}}>
                <Text style={[styles.personName, isSettled && styles.settledText]}>{item.personName}</Text>
                <Text style={[styles.subtitle, isSettled && styles.settledText]}>
                  {isSettled ? 'Settled' : (isOwedToMe ? 'Owes you' : 'You owe')}
                </Text>
             </View>
             <Text style={[styles.amount, { color: textColor }]}>
                {formatCurrency(Math.abs(balance))}
             </Text>
          </View>
        </TouchableOpacity>
      </Link>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.summaryContainer}>
        <View style={[styles.summaryBox, { backgroundColor: '#E8F5E9' }]}>
          <Text style={[styles.summaryLabel, { color: '#1B5E20' }]}>Owed to you</Text>
          <Text style={[styles.summaryValue, { color: '#1B5E20' }]}>{formatCurrency(totalOwedToMe)}</Text>
        </View>
        <View style={[styles.summaryBox, { backgroundColor: '#FFEBEE' }]}>
          <Text style={[styles.summaryLabel, { color: '#B71C1C' }]}>You owe</Text>
          <Text style={[styles.summaryValue, { color: '#B71C1C' }]}>{formatCurrency(totalIOwe)}</Text>
        </View>
      </View>

      <Text style={styles.sectionHeader}>Debts</Text>

      <FlatList
        data={debts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No debts yet.</Text>
            <Text style={styles.emptyText}>Tap + to start tracking.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    backgroundColor: 'transparent'
  },
  summaryBox: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    // Shadow for bold look
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  sectionHeader: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 16,
    marginLeft: 4,
  },
  listContent: {
    paddingBottom: 20,
  },
  card: {
    // We rely on Themed View for background, but here we want card look.
    // Themed View default is background color.
    // If we want a card pop, we might need to override.
    // But let's assume transparent background for touchable, and content handles it.
    marginBottom: 12,
  },
  cardContent: {
    padding: 20,
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(150, 150, 150, 0.1)', // Subtle card background adaptive
  },
  personName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.6,
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  settledText: {
    opacity: 0.4,
    textDecorationLine: 'line-through',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.5,
  },
});
