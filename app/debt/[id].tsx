import { Text, View } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Transaction, useDebts } from '../../context/DebtContext';
import { useThemeColors } from '../../context/ThemeColorsContext';
import { useThemeSettings } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/currency';

export default function DebtDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { debts, deleteDebt, addTransaction, deleteTransaction, getDebtBalance } = useDebts();
  const { activeScheme } = useThemeSettings();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const debt = debts.find(d => d.id === id);

  const [showRepaymentModal, setShowRepaymentModal] = useState(false);
  const [repaymentAmount, setRepaymentAmount] = useState('');

  if (!debt) {
    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <Text style={{ color: colors.onSurface }}>Debt not found</Text>
        </View>
    );
  }

  const balance = getDebtBalance(debt);
  const isOwedToMe = balance > 0;
  const isSettled = balance === 0;

  const handleDelete = () => {
    Keyboard.dismiss();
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
    Keyboard.dismiss();
    if (!repaymentAmount) return;
    const amount = parseFloat(repaymentAmount);
    if (isNaN(amount) || amount <= 0) {
        Alert.alert('Invalid Amount');
        return;
    }

    let type: 'PAYMENT_RECEIVED' | 'PAYMENT_SENT';
    if (balance > 0) type = 'PAYMENT_RECEIVED';
    else if (balance < 0) type = 'PAYMENT_SENT';
    else {
        type = 'PAYMENT_RECEIVED';
    }

    addTransaction(debt.id, amount, type, new Date().toISOString(), 'Repayment');
    setShowRepaymentModal(false);
    setRepaymentAmount('');
  };

  const confirmMarkPaid = () => {
      Keyboard.dismiss();
      if (Math.abs(balance) === 0) return;

      Alert.alert(
          'Mark as Paid',
          `Record a payment of ${formatCurrency(Math.abs(balance))} to settle this debt?`,
          [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Confirm', onPress: () => {
                 const amount = Math.abs(balance);
                 const type = balance > 0 ? 'PAYMENT_RECEIVED' : 'PAYMENT_SENT';
                 addTransaction(debt.id, amount, type, new Date().toISOString(), 'Settled');
              }}
          ]
      );
  };

  // Dynamic font size for modal input
  const getModalInputFontSize = () => {
    const length = repaymentAmount.length;
    if (length > 12) return 24;
    if (length > 9) return 28;
    if (length > 6) return 32;
    return 36;
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
      let label = '';
      let amountColor = colors.onSurface;
      let icon = '';
      let iconBg = colors.surfaceVariant;

      switch(item.type) {
          case 'LENT':
              label = 'You lent';
              amountColor = colors.primary;
              icon = 'arrow-down';
              iconBg = colors.primaryContainer;
              break;
          case 'BORROWED':
              label = 'You borrowed';
              amountColor = colors.error;
              icon = 'arrow-up';
              iconBg = colors.errorContainer;
              break;
          case 'PAYMENT_RECEIVED':
              label = 'They paid';
              amountColor = colors.onSurface;
              icon = 'check';
              iconBg = colors.surfaceVariant;
              break;
          case 'PAYMENT_SENT':
              label = 'You paid';
              amountColor = colors.onSurface;
              icon = 'check';
              iconBg = colors.surfaceVariant;
              break;
      }

      return (
          <View style={[
            styles.transactionItem,
            { backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surface },
            activeScheme === 'dark' ? styles.transactionItemDark : {}
          ]}>
              <View style={[styles.transactionLeft, { backgroundColor: 'transparent' }]}>
                  <View style={[styles.transactionIcon, { backgroundColor: iconBg }]}>
                    <FontAwesome name={icon as any} size={14} color={amountColor} />
                  </View>
                  <View style={[styles.transactionInfo, { backgroundColor: 'transparent' }]}>
                      <Text style={[styles.transactionLabel, { color: colors.onSurface }]}>{label}</Text>
                      <Text style={[styles.transactionDate, { color: colors.onSurfaceVariant }]}>{new Date(item.date).toLocaleDateString()}</Text>
                      {item.note ? <Text style={[styles.transactionNote, { color: colors.onSurfaceVariant }]}>{item.note}</Text> : null}
                  </View>
              </View>
              <View style={{flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent'}}>
                  <Text
                    style={[styles.transactionAmount, { color: amountColor }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                      {formatCurrency(item.amount)}
                  </Text>
                  <Pressable
                    onPress={() => deleteTransaction(debt.id, item.id)}
                    style={({ pressed }) => [
                      styles.deleteButton,
                      pressed && { opacity: 0.6 }
                    ]}
                  >
                      <FontAwesome name="trash-o" size={18} color={colors.outline} />
                  </Pressable>
              </View>
          </View>
      );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: debt.personName }} />

       <View style={[styles.balanceCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.balanceAvatar, { backgroundColor: isOwedToMe ? colors.primaryContainer : colors.errorContainer }]}>
            <FontAwesome
              name={isOwedToMe ? 'arrow-down' : 'arrow-up'}
              size={32}
              color={isOwedToMe ? colors.onPrimaryContainer : colors.onErrorContainer}
            />
          </View>
          <Text style={[styles.balanceLabel, { color: colors.onSurfaceVariant }]}>Current Balance</Text>
          <Text
            style={[styles.balanceAmount, { color: isSettled ? colors.outline : (isOwedToMe ? colors.primary : colors.error) }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
              {formatCurrency(Math.abs(balance))}
          </Text>
          <Text style={[styles.balanceSubtitle, { color: colors.onSurfaceVariant }]}>
              {isSettled ? 'All settled' : (isOwedToMe ? 'They owe you' : 'You owe them')}
          </Text>

          <View style={[styles.actionButtons, { backgroundColor: 'transparent' }]}>
              {!isSettled && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.actionButton,
                      { backgroundColor: colors.primary },
                      pressed && { opacity: 0.9 }
                    ]}
                    onPress={() => setShowRepaymentModal(true)}
                  >
                      <FontAwesome name="money" size={16} color={colors.onPrimary} style={{ marginRight: 6 }} />
                      <Text style={[styles.actionButtonText, { color: colors.onPrimary }]}>Partial Payment</Text>
                  </Pressable>
              )}
               {!isSettled && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.actionButton,
                      styles.secondaryButton,
                      { backgroundColor: colors.surfaceVariant },
                      pressed && { opacity: 0.8 }
                    ]}
                    onPress={confirmMarkPaid}
                  >
                      <FontAwesome name="check-circle" size={16} color={colors.onSurface} style={{ marginRight: 6 }} />
                      <Text style={[styles.actionButtonText, styles.secondaryButtonText, { color: colors.onSurface }]}>Mark Paid</Text>
                  </Pressable>
              )}
          </View>
      </View>

       <Text style={[styles.sectionHeader, { color: colors.onSurface }]}>History</Text>
       <FlatList
           data={[...debt.transactions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())}
           keyExtractor={item => item.id}
           renderItem={renderTransaction}
           contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 100 }]}
           showsVerticalScrollIndicator={false}
           keyboardShouldPersistTaps="handled"
       />

        <View style={styles.footer}>
           <Pressable
             onPress={handleDelete}
             style={({ pressed }) => [
               styles.footerDeleteButton,
               pressed && { opacity: 0.7 }
             ]}
           >
               <FontAwesome name="trash" size={16} color={colors.error} style={{ marginRight: 8 }} />
               <Text style={[styles.deleteButtonText, { color: colors.error }]}>Delete Person</Text>
           </Pressable>
        </View>

       <Modal visible={showRepaymentModal} transparent animationType="fade">
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
              style={styles.modalOverlay}
            >
                <Pressable
                  onPress={() => setShowRepaymentModal(false)}
                  style={styles.modalBackdrop}
                >
                  <Pressable style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                      <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Record Repayment</Text>
                      <Text style={[styles.modalSubtitle, { color: colors.onSurfaceVariant }]}>
                          How much did {isOwedToMe ? debt.personName + ' return' : 'you return'}?
                      </Text>

                      <View style={[styles.modalInputContainer, { backgroundColor: colors.surfaceVariant }]}>
                        <Text style={[styles.modalCurrencySymbol, { color: colors.onSurfaceVariant }]}>Rs.</Text>
                        <TextInput
                            style={[styles.modalInput, { color: colors.onSurface, fontSize: getModalInputFontSize() }]}
                            placeholder="0.00"
                            placeholderTextColor={colors.outline}
                            keyboardType="numeric"
                            value={repaymentAmount}
                            onChangeText={setRepaymentAmount}
                            autoFocus
                            selectTextOnFocus
                        />
                      </View>

                       <View style={styles.modalButtons}>
                           <Pressable
                             style={({ pressed }) => [
                               styles.modalButtonCancel,
                               { backgroundColor: colors.surfaceVariant },
                               pressed && { opacity: 0.8 }
                             ]}
                             onPress={() => setShowRepaymentModal(false)}
                           >
                               <Text style={[styles.modalButtonTextCancel, { color: colors.onSurface }]}>Cancel</Text>
                           </Pressable>
                           <Pressable
                             style={({ pressed }) => [
                               styles.modalButtonConfirm,
                               { backgroundColor: colors.primary },
                               pressed && { opacity: 0.9 }
                             ]}
                             onPress={handleRepayment}
                           >
                               <Text style={[styles.modalButtonTextConfirm, { color: colors.onPrimary }]}>Save</Text>
                           </Pressable>
                      </View>
                  </Pressable>
                </Pressable>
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
    padding: 24,
    paddingTop: 32,
    // borderBottomWidth: 0.5,
  },
  balanceAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceLabel: {
    fontSize: 13,
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.5,
    opacity: 0.7,
  },
  balanceAmount: {
    fontSize: 48,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: -1,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  balanceSubtitle: {
    fontSize: 17,
    marginBottom: 24,
    fontWeight: '500',
  },
  actionButtons: {
      flexDirection: 'row',
      gap: 12,
      width: '100%',
  },
  actionButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderRadius: 16,
      gap: 8,
  },
  secondaryButton: {
  },
  actionButtonText: {
      fontWeight: '700',
      fontSize: 15,
  },
  secondaryButtonText: {
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: '700',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
    letterSpacing: -0.3,
  },
  listContent: {
      paddingHorizontal: 16,
      paddingBottom: 100,
  },
  transactionItem: {
      padding: 16,
      marginHorizontal: 4,
      marginBottom: 8,
      borderRadius: 16,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
  },
  transactionItemDark: {
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  transactionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionLabel: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 2,
  },
  transactionDate: {
      fontSize: 13,
      fontWeight: '500',
  },
  transactionNote: {
      fontSize: 12,
      marginTop: 2,
      fontStyle: 'italic',
  },
  transactionAmount: {
      fontSize: 17,
      fontWeight: '700',
      marginRight: 8,
      fontFamily: 'SpaceGrotesk_700Bold',
  },
  deleteButton: {
    padding: 8,
    marginLeft: 4,
  },
  footer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      padding: 16,
      paddingBottom: 24,
      alignItems: 'center',
      backgroundColor: 'transparent',
  },
  footerDeleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  deleteButtonText: {
      fontSize: 15,
      fontWeight: '600',
  },
  modalOverlay: {
      flex: 1,
      justifyContent: 'center',
      padding: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
      width: '100%',
      borderRadius: 24,
      padding: 24,
      alignItems: 'center',
  },
  modalTitle: {
      fontSize: 22,
      fontWeight: '700',
      marginBottom: 8,
  },
  modalSubtitle: {
      fontSize: 15,
      marginBottom: 24,
      textAlign: 'center',
      fontWeight: '500',
  },
  modalInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 16,
    width: '100%',
    marginBottom: 24,
  },
  modalCurrencySymbol: {
    fontSize: 24,
    fontWeight: '700',
    marginRight: 8,
    opacity: 0.6,
    fontFamily: 'SpaceGrotesk_600SemiBold',
  },
  modalInput: {
      flex: 1,
      fontWeight: '800',
      fontFamily: 'SpaceGrotesk_700Bold',
  },
  modalButtons: {
      flexDirection: 'row',
      width: '100%',
      gap: 12,
  },
  modalButtonCancel: {
      flex: 1,
      padding: 16,
      borderRadius: 14,
      alignItems: 'center',
  },
  modalButtonConfirm: {
      flex: 1,
      padding: 16,
      borderRadius: 14,
      alignItems: 'center',
  },
  modalButtonTextCancel: {
      fontWeight: '700',
      fontSize: 16,
  },
  modalButtonTextConfirm: {
      fontWeight: '700',
      fontSize: 16,
  },
});
