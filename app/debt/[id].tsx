import { StyleSheet, FlatList, TouchableOpacity, Alert, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useDebts, Debt, Transaction } from '../../context/DebtContext';
import { formatCurrency } from '../../utils/currency';
import { useState } from 'react';
import { FontAwesome } from '@expo/vector-icons';

export default function DebtDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { debts, deleteDebt, addTransaction, deleteTransaction, getDebtBalance } = useDebts();

  const debt = debts.find(d => d.id === id);

  const [showRepaymentModal, setShowRepaymentModal] = useState(false);
  const [repaymentAmount, setRepaymentAmount] = useState('');

  if (!debt) {
    return (
        <View style={styles.container}>
            <Text>Debt not found</Text>
        </View>
    );
  }

  const balance = getDebtBalance(debt);
  const isOwedToMe = balance > 0;
  const isSettled = balance === 0;

  const handleDelete = () => {
    Alert.alert(
      'Delete Record',
      'Are you sure you want to delete this entire record? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => {
            deleteDebt(debt.id);
            router.back();
        }},
      ]
    );
  };

  const handleRepayment = () => {
    if (!repaymentAmount) return;
    const amount = parseFloat(repaymentAmount);
    if (isNaN(amount) || amount <= 0) {
        Alert.alert('Invalid Amount');
        return;
    }

    // Determine type based on balance direction
    // If balance > 0 (They owe me), Repayment means PAYMENT_RECEIVED.
    // If balance < 0 (I owe them), Repayment means PAYMENT_SENT.
    // If balance == 0, ambiguous, but usually not needed.

    // However, user might want to lend MORE from here.
    // But this modal is "Record Repayment".

    let type: 'PAYMENT_RECEIVED' | 'PAYMENT_SENT';
    if (balance > 0) type = 'PAYMENT_RECEIVED';
    else if (balance < 0) type = 'PAYMENT_SENT';
    else {
        // Fallback or maybe ask? But for settled, usually you start new loan.
        // Assuming user clicked this when balance was not 0.
        // If 0, maybe default to PAYMENT_RECEIVED?
        type = 'PAYMENT_RECEIVED';
    }

    addTransaction(debt.id, amount, type, new Date().toISOString(), 'Repayment');
    setShowRepaymentModal(false);
    setRepaymentAmount('');
  };

  const confirmMarkPaid = () => {
      if (Math.abs(balance) === 0) return;

      Alert.alert(
          'Mark as Paid',
          `Record a payment of ${formatCurrency(Math.abs(balance))} to settle this debt?`,
          [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Confirm', onPress: () => {
                 setRepaymentAmount(Math.abs(balance).toString());
                 // We can directly call addTransaction here but handleRepayment logic is inside the modal function scope usually.
                 // Let's just replicate logic or call a helper.
                 // Actually, setting state and calling handleRepayment won't work immediately due to async state.
                 // So:
                 const amount = Math.abs(balance);
                 const type = balance > 0 ? 'PAYMENT_RECEIVED' : 'PAYMENT_SENT';
                 addTransaction(debt.id, amount, type, new Date().toISOString(), 'Settled');
              }}
          ]
      );
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
     // Determine color and sign based on type
     // LENT: + (Green for me?) No, LENT means I gave money. It INCREASES what they owe me.
     // BORROWED: - (Red for me?) It INCREASES what I owe them (which is negative balance).
     // PAYMENT_RECEIVED: - (Reduces what they owe me).
     // PAYMENT_SENT: + (Reduces what I owe them).

     // Let's display simple text.
     let label = '';
     let amountColor = '#000';
     let sign = '';

     switch(item.type) {
         case 'LENT':
             label = 'You lent';
             amountColor = '#2E7D32';
             sign = '+';
             break;
         case 'BORROWED':
             label = 'You borrowed';
             amountColor = '#C62828';
             sign = '-'; // relative to "They Owe Me"
             break;
         case 'PAYMENT_RECEIVED':
             label = 'They paid';
             amountColor = '#000'; // Neutral or reducing
             sign = '-';
             break;
         case 'PAYMENT_SENT':
             label = 'You paid';
             amountColor = '#000';
             sign = '+';
             break;
     }

     return (
         <View style={styles.transactionItem}>
             <View>
                 <Text style={styles.transactionLabel}>{label}</Text>
                 <Text style={styles.transactionDate}>{new Date(item.date).toLocaleDateString()}</Text>
                 {item.note ? <Text style={styles.transactionNote}>{item.note}</Text> : null}
             </View>
             <View style={{flexDirection: 'row', alignItems: 'center'}}>
                 <Text style={[styles.transactionAmount, { color: amountColor }]}>
                     {formatCurrency(item.amount)}
                 </Text>
                 <TouchableOpacity onPress={() => deleteTransaction(debt.id, item.id)} style={{marginLeft: 10, padding: 5}}>
                     <FontAwesome name="trash" size={16} color="#ccc" />
                 </TouchableOpacity>
             </View>
         </View>
     );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: debt.personName }} />

      <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Current Balance</Text>
          <Text style={[styles.balanceAmount, { color: isSettled ? '#888' : (isOwedToMe ? '#2E7D32' : '#C62828') }]}>
              {formatCurrency(Math.abs(balance))}
          </Text>
          <Text style={styles.balanceSubtitle}>
              {isSettled ? 'All settled' : (isOwedToMe ? 'They owe you' : 'You owe them')}
          </Text>

          <View style={styles.actionButtons}>
             {!isSettled && (
                 <TouchableOpacity style={styles.actionButton} onPress={() => setShowRepaymentModal(true)}>
                     <Text style={styles.actionButtonText}>Record Payment</Text>
                 </TouchableOpacity>
             )}
              {!isSettled && (
                 <TouchableOpacity style={[styles.actionButton, styles.secondaryButton]} onPress={confirmMarkPaid}>
                     <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>Mark Paid</Text>
                 </TouchableOpacity>
             )}
          </View>
      </View>

      <Text style={styles.sectionHeader}>History</Text>
      <FlatList
          data={[...debt.transactions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())}
          keyExtractor={item => item.id}
          renderItem={renderTransaction}
          contentContainerStyle={styles.listContent}
      />

      <View style={styles.footer}>
         <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
             <Text style={styles.deleteButtonText}>Delete Person</Text>
         </TouchableOpacity>
      </View>

      <Modal visible={showRepaymentModal} transparent animationType="fade">
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                  <Text style={styles.modalTitle}>Record Repayment</Text>
                  <Text style={styles.modalSubtitle}>
                      How much did {isOwedToMe ? debt.personName + ' return' : 'you return'}?
                  </Text>

                  <TextInput
                      style={styles.modalInput}
                      placeholder="0.00"
                      keyboardType="numeric"
                      value={repaymentAmount}
                      onChangeText={setRepaymentAmount}
                      autoFocus
                  />

                  <View style={styles.modalButtons}>
                      <TouchableOpacity style={styles.modalButtonCancel} onPress={() => setShowRepaymentModal(false)}>
                          <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.modalButtonConfirm} onPress={handleRepayment}>
                          <Text style={styles.modalButtonTextConfirm}>Save</Text>
                      </TouchableOpacity>
                  </View>
              </View>
          </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  balanceCard: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  balanceLabel: {
    fontSize: 14,
    textTransform: 'uppercase',
    color: '#888',
    fontWeight: '600',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 48,
    fontWeight: '800',
    marginBottom: 4,
  },
  balanceSubtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 24,
  },
  actionButtons: {
      flexDirection: 'row',
      gap: 12,
  },
  actionButton: {
      backgroundColor: '#000',
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 12,
  },
  secondaryButton: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: '#ccc',
  },
  actionButtonText: {
      color: '#fff',
      fontWeight: 'bold',
      fontSize: 14,
  },
  secondaryButtonText: {
      color: '#000',
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    margin: 16,
    marginBottom: 8,
  },
  listContent: {
      paddingBottom: 100,
  },
  transactionItem: {
      backgroundColor: '#fff',
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 8,
      borderRadius: 12,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
  },
  transactionLabel: {
      fontSize: 16,
      fontWeight: '600',
  },
  transactionDate: {
      fontSize: 12,
      color: '#888',
      marginTop: 2,
  },
  transactionNote: {
      fontSize: 12,
      color: '#666',
      marginTop: 2,
      fontStyle: 'italic',
  },
  transactionAmount: {
      fontSize: 16,
      fontWeight: 'bold',
  },
  footer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      padding: 20,
      backgroundColor: 'transparent',
      alignItems: 'center',
  },
  deleteButton: {
      padding: 12,
  },
  deleteButtonText: {
      color: '#C62828',
      fontSize: 14,
      fontWeight: '600',
  },
  modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      padding: 20,
  },
  modalContent: {
      backgroundColor: '#fff',
      borderRadius: 20,
      padding: 24,
      alignItems: 'center',
  },
  modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 8,
  },
  modalSubtitle: {
      fontSize: 14,
      color: '#666',
      marginBottom: 20,
      textAlign: 'center',
  },
  modalInput: {
      fontSize: 32,
      fontWeight: 'bold',
      borderBottomWidth: 1,
      borderBottomColor: '#ddd',
      width: '80%',
      textAlign: 'center',
      marginBottom: 24,
      padding: 8,
  },
  modalButtons: {
      flexDirection: 'row',
      width: '100%',
      gap: 12,
  },
  modalButtonCancel: {
      flex: 1,
      padding: 14,
      borderRadius: 12,
      backgroundColor: '#f5f5f5',
      alignItems: 'center',
  },
  modalButtonConfirm: {
      flex: 1,
      padding: 14,
      borderRadius: 12,
      backgroundColor: '#000',
      alignItems: 'center',
  },
  modalButtonTextCancel: {
      color: '#000',
      fontWeight: 'bold',
  },
  modalButtonTextConfirm: {
      color: '#fff',
      fontWeight: 'bold',
  },
});
