export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  sectionId?: string; 
  password?: string;
  status: 'active' | 'inactive';
}

export interface Section {
  id: string;
  name: string;
  managerId: string;
}

export type TransactionType = 'income' | 'expense';
export type TransactionStatus = 'pending' | 'approved' | 'rejected';

export interface Transaction {
  id: string;
  sectionId: string;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  remarks?: string;
  isAdvanceSalary?: boolean;
  employeeName?: string;
  approvedBy?: string;
  createdBy: string;
  rejectionReason?: string;
}

export type TransferStatus = 'pending' | 'approved' | 'rejected';

export interface Transfer {
    id: string;
    fromSectionId: string;
    toSectionId: string;
    amount: number;
    status: TransferStatus;
    initiatedBy: string;
    date: string;
    reason: string;
    rejectionReason?: string;
    resolvedBy?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  timestamp: string;
  details: string;
}

export interface Notification {
  id: string;
  userId: string; // ID of the user to be notified, or 'admin' for all admins
  message: string;
  timestamp: string;
  isRead: boolean;
  linkTo?: string; // e.g., '/transactions'
}