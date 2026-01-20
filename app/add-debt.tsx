import { StyleSheet, TextInput, TouchableOpacity, Platform, Alert, ScrollView, KeyboardAvoidingView } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useState } from 'react';
import { useRouter, Stack } from 'expo-router';
import { useDebts } from '../context/DebtContext';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Contacts from 'expo-contacts';
import { FontAwesome } from '@expo/vector-icons';
import { FlatList, Modal } from 'react-native';

export default function AddDebtScreen() {
  const router = useRouter();
  const { addDebt, debts, addTransaction } = useDebts();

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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Stack.Screen options={{ title: 'New Transaction', headerBackTitle: 'Cancel' }} />

        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeButton, type === 'LENT' && styles.typeButtonActive, { backgroundColor: type === 'LENT' ? '#E8F5E9' : '#f5f5f5' }]}
            onPress={() => setType('LENT')}
          >
             <Text style={[styles.typeText, type === 'LENT' ? { color: '#2E7D32' } : { color: '#888' }]}>I Lent</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, type === 'BORROWED' && styles.typeButtonActive, { backgroundColor: type === 'BORROWED' ? '#FFEBEE' : '#f5f5f5' }]}
            onPress={() => setType('BORROWED')}
          >
             <Text style={[styles.typeText, type === 'BORROWED' ? { color: '#C62828' } : { color: '#888' }]}>I Borrowed</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.formGroup}>
           <Text style={styles.label}>Amount</Text>
           <TextInput
             style={styles.amountInput}
             placeholder="0"
             keyboardType="numeric"
             value={amount}
             onChangeText={setAmount}
             autoFocus
           />
        </View>

        <View style={styles.formGroup}>
           <Text style={styles.label}>Person</Text>
           <View style={{ flexDirection: 'row', gap: 10 }}>
             <TextInput
               style={[styles.input, { flex: 1 }]}
               placeholder="Enter name"
               value={personName}
               onChangeText={setPersonName}
             />
             <TouchableOpacity style={styles.iconButton} onPress={handlePickContact}>
                <FontAwesome name="address-book" size={24} color="#000" />
             </TouchableOpacity>
           </View>
        </View>

         <View style={styles.formGroup}>
           <Text style={styles.label}>Note (Optional)</Text>
           <TextInput
             style={styles.input}
             placeholder="e.g., Lunch, Taxi"
             value={note}
             onChangeText={setNote}
           />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Date</Text>
          <View style={styles.dateRow}>
            {Platform.OS === 'android' && (
               <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.dateButton}>
                 <Text style={styles.dateText}>{date.toLocaleDateString()}</Text>
               </TouchableOpacity>
            )}
            {(Platform.OS === 'ios' || showDatePicker) && (
              <DateTimePicker
                value={date}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                   setShowDatePicker(false);
                   if (selectedDate) setDate(selectedDate);
                }}
                style={Platform.OS === 'ios' ? { alignSelf: 'flex-start' } : undefined}
              />
            )}
          </View>
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
           <Text style={styles.saveButtonText}>Save Transaction</Text>
        </TouchableOpacity>

      </ScrollView>

      <Modal visible={showContactModal} animationType="slide" presentationStyle="pageSheet">
          <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Select Contact</Text>
                  <TouchableOpacity onPress={() => setShowContactModal(false)}>
                      <Text style={styles.modalClose}>Close</Text>
                  </TouchableOpacity>
              </View>
              <FlatList
                  data={deviceContacts}
                  keyExtractor={(item) => ((item as any).id as string) || item.name}
                  renderItem={({ item }) => (
                      <TouchableOpacity style={styles.contactItem} onPress={() => selectContact(item)}>
                          <Text style={styles.contactName}>{item.name}</Text>
                      </TouchableOpacity>
                  )}
              />
          </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 30,
  },
  modalContainer: {
      flex: 1,
      backgroundColor: '#fff',
      paddingTop: 20,
  },
  modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: '#eee',
  },
  modalTitle: {
      fontSize: 18,
      fontWeight: 'bold',
  },
  modalClose: {
      fontSize: 16,
      color: 'blue',
  },
  contactItem: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#f0f0f0',
  },
  contactName: {
      fontSize: 16,
  },
  iconButton: {
      backgroundColor: '#f0f0f0',
      padding: 16,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 30,
    borderRadius: 12,
    overflow: 'hidden',
  },
  typeButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  typeButtonActive: {
    borderColor: 'rgba(0,0,0,0.05)',
  },
  typeText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: 'rgba(150,150,150,0.1)',
    padding: 16,
    borderRadius: 12,
    fontSize: 18,
  },
  amountInput: {
    fontSize: 48,
    fontWeight: 'bold',
    paddingVertical: 8,
  },
  dateRow: {
    alignItems: 'flex-start',
  },
  dateButton: {
    padding: 12,
    backgroundColor: 'rgba(150,150,150,0.1)',
    borderRadius: 8,
  },
  dateText: {
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#000', // Bold black button
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
