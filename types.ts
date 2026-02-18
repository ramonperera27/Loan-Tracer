
export enum PaymentMethod {
  MONTHLY = 'Monthly',
  WEEKLY = 'Weekly',
  WEEKDAYS = 'Week Days',
  DAILY = 'Daily'
}

export interface Installment {
  id: string;
  loanId: string;
  dueDate: string;
  amount: number;
  isPaid: boolean;
  paidDate?: string;
}

export interface Loan {
  id: string;
  borrowerName: string;
  paymentMethod: PaymentMethod;
  loanAmount: number;
  installmentsCount: number;
  installmentAmount: number;
  startDate: string;
  createdAt: string;
  status: 'active' | 'completed';
}

export interface User {
  username: string;
  pin: string;
}

export interface AppSettings {
  reminderTime: string; // HH:mm
}

export type View = 'HOME' | 'AUTH' | 'MENU' | 'ADD_LOAN' | 'ALL_RECORDS' | 'FILTER_BORROWER' | 'UPDATE_PAYMENTS' | 'SETTINGS' | 'SPLASH';
