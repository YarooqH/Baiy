import { Text, View } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Contacts from 'expo-contacts';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDebts } from '../context/DebtContext';
import { useThemeColors } from '../context/ThemeColorsContext';
import { useThemeSettings } from '../context/ThemeContext';

export default function AddDebtScreen() {
  const router = useRouter();
  const { addDebt, debts, addTransaction } = useDebts();
  const { activeScheme } = useThemeSettings();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const [amount, setAmount] = useState('');
  const [personName, setPersonName] = useState('');
  const [contactId, setContactId] = useState<string | undefined>(undefined);
  const [type, setType] = useState<'LENT' | 'BORROWED'>('LENT');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [note, setNote] = useState('');

  const [showContactModal, setShowContactModal] = useState(false);
  const [deviceContacts, setDeviceContacts] = useState<Contacts.Contact[]>([]);

  const handlePickContact = async () => {
    Keyboard.dismiss();
    const { status } = await Contacts.requestPermissionsAsync();
    if (status === 'granted') {
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name],
        sort: Contacts.SortTypes.FirstName,
      });

      if (data.length > 0) {
        setDeviceContacts(data.filter(c => c.name));
        setShowContactModal(true);
      } else {
        Alert.alert('No contacts found');
      }
    } else {
      Alert.alert('Permission required', 'Please allow access to contacts to select a person.');
    }
  };

  const selectContact = (contact: Contacts.Contact) => {
      setPersonName(contact.name);
      if ('id' in contact) {
          setContactId(contact.id as string);
      }
      setShowContactModal(false);
  };

  const handleSave = () => {
    Keyboard.dismiss();
    if (!amount || !personName) {
      Alert.alert('Missing Info', 'Please enter an amount and a name.');
      return;
    }
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) {
        Alert.alert('Invalid Amount', 'Please enter a valid positive number.');
        return;
    }

    // Check if person exists (case-insensitive fuzzy match)
    const existingDebt = debts.find(d => d.personName.trim().toLowerCase() === personName.trim().toLowerCase());

    if (existingDebt) {
       addTransaction(existingDebt.id, val, type, date.toISOString(), note);
    } else {
       addDebt(personName, contactId, {
         amount: val,
         type: type,
         date: date.toISOString(),
         note
       });
    }

    router.back();
  };

  // Dynamic font size for amount input
  const getAmountFontSize = () => {
    const length = amount.length;
    if (length > 12) return 28;
    if (length > 9) return 32;
    if (length > 6) return 36;
    return 40;
  };

  // Calculate keyboard vertical offset based on platform and header
  const keyboardVerticalOffset = Platform.OS === 'ios' ? insets.top + 60 : 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={keyboardVerticalOffset}
      style={[styles.container, { backgroundColor: colors.background }]}
      enabled
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 20 }
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <Stack.Screen options={{ title: 'New Transaction', headerBackTitle: 'Cancel' }} />

        {/* Transaction Type Selector */}
        <View style={styles.typeSelectorContainer}>
          <Text style={[styles.sectionLabel]}>Transaction Type</Text>
          <View style={styles.typeSelector}>
            <Pressable
              style={({ pressed }) => [
                styles.typeButton,
                type === 'LENT' && [
                  { backgroundColor: activeScheme === 'dark' ? colors.primaryContainer : colors.primaryContainer },
                  styles.typeButtonActive
                ],
                // type === 'LENT' && activeScheme === 'light' && { borderColor: colors.primary },
                // type === 'LENT' && activeScheme === 'dark' && { borderColor: colors.primary },
                pressed && { opacity: 0.8 }
              ]}
              onPress={() => setType('LENT')}
            >
              <View style={[styles.typeIcon, {
                backgroundColor: type === 'LENT'
                  ? (activeScheme === 'dark' ? colors.primary : colors.primary)
                  : colors.surfaceVariant
              }]}>
                <FontAwesome
                  name="arrow-down"
                  size={16}
                  color={type === 'LENT' ? colors.surface : colors.surface}
                />
              </View>
              <Text style={[styles.typeText, { color: type === 'LENT' ? colors.onPrimaryContainer : colors.onSurfaceVariant }]}>
                Lent
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.typeButton,
                type === 'BORROWED' && [
                  { backgroundColor: activeScheme === 'dark' ? colors.errorContainer : colors.errorContainer },
                  styles.typeButtonActive
                ],
                // type === 'BORROWED' && activeScheme === 'light' && { borderColor: colors.error },
                // type === 'BORROWED' && activeScheme === 'dark' && { borderColor: colors.error },
                pressed && { opacity: 0.8 }
              ]}
              onPress={() => setType('BORROWED')}
            >
              <View style={[styles.typeIcon, {
                backgroundColor: type === 'BORROWED'
                  ? (activeScheme === 'dark' ? colors.error : colors.error)
                  : colors.surfaceVariant
              }]}>
                <FontAwesome
                  name="arrow-up"
                  size={16}
                  color={type === 'BORROWED' ? colors.surface : colors.surface}
                />
              </View>
              <Text style={[styles.typeText, { color: type === 'BORROWED' ? colors.onErrorContainer : colors.onSurfaceVariant }]}>
                Borrowed
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Amount Input */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Amount</Text>
          <View style={[
            styles.amountContainer,
            { backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surfaceVariant },
            activeScheme === 'dark' ? styles.amountContainerDark : {}
          ]}>
            <Text style={[styles.currencySymbol, { color: colors.onSurfaceVariant }]}>Rs.</Text>
            <TextInput
              style={[styles.amountInput, {
                color: colors.onSurface,
                fontSize: getAmountFontSize(),
                backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surfaceVariant,
                borderRadius: 20
              }]}
              placeholder="0"
              placeholderTextColor={colors.outline}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              autoFocus
              selectTextOnFocus
            />
          </View>
        </View>

        {/* Person Input */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Person</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[
              styles.inputContainer,
              { flex: 1, backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surfaceVariant },
              activeScheme === 'dark' ? styles.inputContainerDark : {}
            ]}>
              <TextInput
                style={[styles.input, { color: colors.onSurface }]}
                placeholder="Enter name"
                placeholderTextColor={colors.outline}
                value={personName}
                onChangeText={setPersonName}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => {
                  // Focus next field
                }}
              />
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.iconButton,
                { backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surfaceVariant },
                activeScheme === 'dark' ? styles.iconButtonDark : {},
                pressed && { opacity: 0.7 }
              ]}
              onPress={handlePickContact}
            >
              <FontAwesome name="address-book" size={25} color={colors.primary} />
            </Pressable>
          </View>
        </View>

        {/* Note Input */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Note (Optional)</Text>
          <View style={[
            styles.inputContainer,
            { backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surfaceVariant },
            activeScheme === 'dark' ? styles.inputContainerDark : {}
          ]}>
            <TextInput
              style={[styles.input, { color: colors.onSurface }]}
              placeholder="e.g., Lunch, Taxi"
              placeholderTextColor={colors.outline}
              value={note}
              onChangeText={setNote}
              autoCapitalize="sentences"
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />
          </View>
        </View>

        {/* Date Picker */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Date</Text>
          {Platform.OS === 'android' ? (
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setShowDatePicker(true);
              }}
              style={({ pressed }) => [
                styles.dateButton,
                { backgroundColor: activeScheme === 'dark' ? 'transparent' : colors.surfaceVariant },
                activeScheme === 'dark' ? styles.dateButtonDark : {},
                pressed && { opacity: 0.8 }
              ]}
            >
              <FontAwesome name="calendar" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={[styles.dateText, { color: colors.onSurface }]}>{date.toLocaleDateString()}</Text>
            </Pressable>
          ) : (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                 if (selectedDate) setDate(selectedDate);
              }}
              style={{ alignSelf: 'flex-start' }}
            />
          )}
          {Platform.OS === 'android' && showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                 setShowDatePicker(false);
                 if (selectedDate) setDate(selectedDate);
              }}
            />
          )}
        </View>

        {/* Save Button */}
        <Pressable
          style={({ pressed }) => [
            styles.saveButton,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.9 }
          ]}
          onPress={handleSave}
        >
          <FontAwesome name="check" size={20} color={colors.onPrimary} style={{ marginRight: 8 }} />
          <Text style={[styles.saveButtonText, { color: colors.onPrimary }]}>Save Transaction</Text>
        </Pressable>

      </ScrollView>

      {/* Contact Modal */}
      <Modal visible={showContactModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modalContainer, { backgroundColor: colors.surface }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.outlineVariant }]}>
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Select Contact</Text>
            <Pressable onPress={() => setShowContactModal(false)} style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}>
              <Text style={[styles.modalClose, { color: colors.primary }]}>Close</Text>
            </Pressable>
          </View>
          <FlatList
            data={deviceContacts}
            keyExtractor={(item) => ((item as any).id as string) || item.name}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [
                  styles.contactItem,
                  { borderBottomColor: colors.outlineVariant },
                  pressed && { backgroundColor: colors.surfaceVariant }
                ]}
                onPress={() => selectContact(item)}
              >
                <View style={[styles.contactAvatar, { backgroundColor: colors.primaryContainer }]}>
                  <Text style={[styles.contactAvatarText, { color: colors.onPrimaryContainer }]}>
                    {item.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={[styles.contactName, { color: colors.onSurface }]}>{item.name}</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 8
  },
  typeSelectorContainer: {
    marginBottom: 32,
    padding: 20,
    borderRadius: 16,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    opacity: 0.7,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    gap: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeButtonActive: {},
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  formGroup: {
    marginBottom: 24,
    // backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    opacity: 0.7,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 20,
  },
  amountContainerDark: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: '700',
    marginRight: 8,
    opacity: 0.6,
    fontFamily: 'SpaceGrotesk_600SemiBold',
  },
  amountInput: {
    flex: 1,
    fontWeight: '700',
    letterSpacing: -1,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  inputContainer: {
    borderRadius: 16,
    padding: 4,
  },
  inputContainerDark: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  input: {
    fontSize: 17,
    fontWeight: '500',
    padding: 16,
    minHeight: 56,
  },
  iconButton: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  iconButtonDark: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
  },
  dateButtonDark: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    paddingTop: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalClose: {
    fontSize: 17,
    fontWeight: '600',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    gap: 12,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactAvatarText: {
    fontSize: 18,
    fontWeight: '700',
  },
  contactName: {
    fontSize: 17,
    fontWeight: '600',
  },
});
