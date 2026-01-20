import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type TransactionType = 'LENT' | 'BORROWED' | 'PAYMENT_RECEIVED' | 'PAYMENT_SENT';

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  date: string; // ISO String
  note?: string;
}

export interface Debt {
  id: string;
  personName: string;
  contactId?: string;
  transactions: Transaction[];
}

interface DebtContextType {
  debts: Debt[];
  addDebt: (personName: string, contactId?: string, initialTransaction?: { amount: number; type: TransactionType; date: string; note?: string }) => void;
  addTransaction: (debtId: string, amount: number, type: TransactionType, date: string, note?: string) => void;
  deleteDebt: (id: string) => void;
  deleteTransaction: (debtId: string, transactionId: string) => void;
  getDebtBalance: (debt: Debt) => number;
}

const DebtContext = createContext<DebtContextType | undefined>(undefined);

export const DebtProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [debts, setDebts] = useState<Debt[]>([]);

  useEffect(() => {
    loadDebts();
  }, []);

  const loadDebts = async () => {
    try {
      const stored = await AsyncStorage.getItem('debts');
      if (stored) {
        setDebts(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load debts', e);
    }
  };

  const saveDebts = async (newDebts: Debt[]) => {
    setDebts(newDebts);
    try {
      await AsyncStorage.setItem('debts', JSON.stringify(newDebts));
    } catch (e) {
      console.error('Failed to save debts', e);
    }
  };

  const addDebt = (personName: string, contactId?: string, initialTransaction?: { amount: number; type: TransactionType; date: string; note?: string }) => {
    const newDebt: Debt = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      personName,
      contactId,
      transactions: initialTransaction ? [{
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        ...initialTransaction
      }] : [],
    };
    saveDebts([...debts, newDebt]);
  };

  const addTransaction = (debtId: string, amount: number, type: TransactionType, date: string, note?: string) => {
    const newDebts = debts.map(d => {
      if (d.id === debtId) {
        return {
          ...d,
          transactions: [...d.transactions, {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            amount,
            type,
            date,
            note
          }]
        };
      }
      return d;
    });
    saveDebts(newDebts);
  };

  const deleteDebt = (id: string) => {
    saveDebts(debts.filter(d => d.id !== id));
  };

  const deleteTransaction = (debtId: string, transactionId: string) => {
     const newDebts = debts.map(d => {
      if (d.id === debtId) {
        return {
          ...d,
          transactions: d.transactions.filter(t => t.id !== transactionId)
        };
      }
      return d;
    });
    saveDebts(newDebts);
  };

  const getDebtBalance = (debt: Debt) => {
    return debt.transactions.reduce((acc, t) => {
      if (t.type === 'LENT' || t.type === 'PAYMENT_SENT') {
        return acc + t.amount;
      } else {
        return acc - t.amount;
      }
    }, 0);
  };

  return (
    <DebtContext.Provider value={{ debts, addDebt, addTransaction, deleteDebt, deleteTransaction, getDebtBalance }}>
      {children}
    </DebtContext.Provider>
  );
};

export const useDebts = () => {
  const context = useContext(DebtContext);
  if (!context) throw new Error('useDebts must be used within a DebtProvider');
  return context;
};
