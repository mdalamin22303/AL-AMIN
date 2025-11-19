import type { Transaction, Section, ActivityLog, User, Transfer, TransactionStatus, Notification, UserRole } from '../types';

// --- MOCK DATABASE ---

export let mockUsers: User[] = [
    { id: 'admin01', name: 'Admin', email: 'admin@test.com', role: 'admin', password: 'admin123', status: 'active' },
    { id: 'user01', name: 'Garments Manager', email: 'garments@test.com', role: 'user', sectionId: 'garments', password: 'garments123', status: 'active' },
    { id: 'user02', name: 'Office Manager', email: 'office@test.com', role: 'user', sectionId: 'office', password: 'office123', status: 'active' },
];

export let mockSections: Section[] = [
    { id: 'garments', name: 'Garments', managerId: 'user01' },
    { id: 'office', name: 'Office', managerId: 'user02' },
];

export let mockTransactions: Transaction[] = [
    { id: 't01', sectionId: 'garments', date: new Date(Date.now() - 86400000 * 2).toISOString(), description: 'Fabric Purchase', amount: 15000, type: 'expense', status: 'approved', createdBy: 'user01', approvedBy: 'admin01' },
    { id: 't02', sectionId: 'garments', date: new Date(Date.now() - 86400000).toISOString(), description: 'Client Payment', amount: 50000, type: 'income', status: 'approved', createdBy: 'user01' },
    { id: 't03', sectionId: 'office', date: new Date(Date.now() - 86400000 * 3).toISOString(), description: 'Stationery Supplies', amount: 2500, type: 'expense', status: 'rejected', createdBy: 'user02', rejectionReason: 'Invoice copy not attached.' },
    { id: 't04', sectionId: 'office', date: new Date().toISOString(), description: 'Utility Bill', amount: 8000, type: 'expense', status: 'pending', createdBy: 'user02' },
    { id: 't05', sectionId: 'garments', date: new Date().toISOString(), description: 'Advance Salary for John Doe', amount: 5000, type: 'expense', status: 'pending', createdBy: 'user01', isAdvanceSalary: true, employeeName: 'John Doe' },
];

export let mockTransfers: Transfer[] = [
    { id: 'tr01', fromSectionId: 'garments', toSectionId: 'office', amount: 10000, status: 'pending', initiatedBy: 'user01', date: new Date().toISOString(), reason: 'Purchase of new office chairs' }
];

export let mockActivityLog: ActivityLog[] = [
    { id: 'log01', userId: 'user01', userName: 'Garments Manager', action: 'Added Expense', details: 'Added expense of 15000 for Fabric Purchase', timestamp: new Date(Date.now() - 86400000 * 2).toISOString() },
    { id: 'log02', userId: 'admin01', userName: 'Admin', action: 'Approved Expense', details: 'Approved expense t01', timestamp: new Date(Date.now() - 86400000 * 2).toISOString() },
];

export let mockNotifications: Notification[] = [
    { id: 'n01', userId: 'user02', message: 'Your expense "Utility Bill" has been approved.', timestamp: new Date(Date.now() - 3600000).toISOString(), isRead: true, linkTo: '/transactions' },
    { id: 'n02', userId: 'admin', message: 'Garments Manager submitted a new expense for "Advance Salary for John Doe".', timestamp: new Date().toISOString(), isRead: false, linkTo: '/transactions' },
    { id: 'n03', userId: 'admin', message: 'A new transfer of ৳10,000.00 from Garments to Office is awaiting your approval.', timestamp: new Date().toISOString(), isRead: false, linkTo: '/dashboard' },
];

// --- HELPER ---
const formatCurrency = (amount: number): string => {
    return `৳${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// --- UTILITY FUNCTIONS ---

const logActivity = (user: User, action: string, details: string) => {
    const newLog: ActivityLog = {
        id: `log${Date.now()}`,
        userId: user.id,
        userName: user.name,
        action,
        details,
        timestamp: new Date().toISOString(),
    };
    mockActivityLog.unshift(newLog);
};

const addNotification = (userId: string, message: string, linkTo: string = '/transactions') => {
    const newNotification: Notification = {
        id: `n${Date.now()}`,
        userId,
        message,
        timestamp: new Date().toISOString(),
        isRead: false,
        linkTo,
    };
    mockNotifications.unshift(newNotification);
};

// --- API SIMULATION ---

export const firebaseService = {
    // Auth
    loginUser: async (email: string, password: string): Promise<User | null> => {
        const foundUser = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password && u.status === 'active');
        return foundUser || null;
    },

    changePassword: async (userId: string, currentPass: string, newPass: string): Promise<{success: boolean, message: string}> => {
        const userIndex = mockUsers.findIndex(u => u.id === userId);
        if (userIndex > -1) {
            if (mockUsers[userIndex].password !== currentPass) {
                return { success: false, message: 'Current password is incorrect.' };
            }
            mockUsers[userIndex].password = newPass;
            logActivity(mockUsers[userIndex], 'Changed Password', 'User updated their password.');
            return { success: true, message: 'Password updated successfully.' };
        }
        return { success: false, message: 'User not found.' };
    },

    // Transactions
    getTransactions: async (sectionId?: string) => {
        if (sectionId) {
            return mockTransactions.filter(t => t.sectionId === sectionId);
        }
        return mockTransactions;
    },
    addTransaction: async (transaction: Omit<Transaction, 'id' | 'date' | 'status'>, user: User) => {
        const newTransaction: Transaction = {
            ...transaction,
            id: `t${Date.now()}`,
            date: new Date().toISOString(),
            status: transaction.type === 'income' ? 'approved' : 'pending',
        };
        mockTransactions.unshift(newTransaction);
        logActivity(user, `Added ${transaction.type}`, `Added ${transaction.type} of ${transaction.amount} for "${transaction.description}"`);
        if (transaction.type === 'expense') {
            const sectionName = mockSections.find(s => s.id === transaction.sectionId)?.name || 'a section';
            addNotification('admin', `${user.name} from ${sectionName} submitted a new expense for approval: "${transaction.description}"`);
        }
        return newTransaction;
    },
    updateTransactionStatus: async (transactionId: string, status: TransactionStatus, admin: User, reason?: string) => {
        const txIndex = mockTransactions.findIndex(t => t.id === transactionId);
        if (txIndex > -1) {
            mockTransactions[txIndex].status = status;
            mockTransactions[txIndex].approvedBy = admin.id;
            if (status === 'rejected' && reason) {
                mockTransactions[txIndex].rejectionReason = reason;
            }
            logActivity(admin, `Updated Expense Status`, `Set status of transaction ${transactionId} to ${status}`);
            const tx = mockTransactions[txIndex];
            addNotification(
                tx.createdBy,
                `Your expense for "${tx.description}" was ${status}.${reason ? ` Reason: ${reason}` : ''}`
            );
            return mockTransactions[txIndex];
        }
        return null;
    },

    adminAddFundsToSection: async (sectionId: string, amount: number, description: string, admin: User) => {
        const section = mockSections.find(s => s.id === sectionId);
        if (!section) {
            throw new Error("Section not found.");
        }

        const newIncomeTransaction: Transaction = {
            id: `t${Date.now()}`,
            sectionId,
            date: new Date().toISOString(),
            description,
            amount,
            type: 'income',
            status: 'approved', // Admin action is auto-approved
            createdBy: admin.id,
            approvedBy: admin.id,
        };

        mockTransactions.unshift(newIncomeTransaction);
        logActivity(admin, 'Admin Cash In', `Added ${formatCurrency(amount)} to ${section.name} for "${description}"`);
        
        // Notify the section manager
        if (section.managerId) {
            addNotification(
                section.managerId,
                `An admin has added ${formatCurrency(amount)} to your section's funds for: "${description}"`
            );
        }

        return newIncomeTransaction;
    },
    
    // Transfers
    getAllTransfers: async () => mockTransfers,
    initiateTransfer: async (fromSectionId: string, toSectionId: string, amount: number, reason: string, user: User) => {
        const fromSectionName = mockSections.find(s => s.id === fromSectionId)?.name || fromSectionId;
        const toSectionName = mockSections.find(s => s.id === toSectionId)?.name || toSectionId;
        
        // 1. Create an immediate, approved expense for the sender to deduct funds
        const expenseForSender: Transaction = {
            id: `t${Date.now()}`,
            sectionId: fromSectionId,
            date: new Date().toISOString(),
            description: `Transfer to ${toSectionName} for "${reason}"`,
            amount,
            type: 'expense',
            status: 'approved', // Immediately deducted
            createdBy: user.id,
            approvedBy: 'system' // System approved as it's a transfer
        };
        mockTransactions.unshift(expenseForSender);

        // 2. Create the pending transfer record for the admin to approve
        const newTransfer: Transfer = {
            id: `tr${Date.now()}`,
            fromSectionId,
            toSectionId,
            amount,
            status: 'pending',
            initiatedBy: user.id,
            date: new Date().toISOString(),
            reason,
        };
        mockTransfers.unshift(newTransfer);

        logActivity(user, 'Initiated Transfer', `Initiated transfer of ${amount} from ${fromSectionName} to ${toSectionName} for: ${reason}`);
        
        // 3. Notify admin for approval
        addNotification(
            'admin',
            `A new transfer of ${formatCurrency(amount)} from ${fromSectionName} to ${toSectionName} is awaiting your approval.`,
            '/dashboard'
        );

        return newTransfer;
    },
    resolveTransferByAdmin: async (transferId: string, action: 'approved' | 'rejected', admin: User, reason?: string) => {
        const transferIndex = mockTransfers.findIndex(t => t.id === transferId);
        if (transferIndex === -1) {
             throw new Error("Transfer not found.");
        }
        
        const currentTransfer = mockTransfers[transferIndex];
        if (currentTransfer.status !== 'pending') {
             throw new Error("This transfer has already been resolved.");
        }

        // 1. Update the transfer's status
        currentTransfer.status = action;
        currentTransfer.resolvedBy = admin.id;
        if (action === 'rejected' && reason) {
            currentTransfer.rejectionReason = reason;
        }

        const fromSectionName = mockSections.find(s => s.id === currentTransfer.fromSectionId)?.name || currentTransfer.fromSectionId;
        const toSectionName = mockSections.find(s => s.id === currentTransfer.toSectionId)?.name || currentTransfer.toSectionId;
        
        // 2. Create a corresponding income transaction to complete the money movement
        if (action === 'approved') {
            const incomeForReceiver: Transaction = {
                id: `t${Date.now()}`,
                sectionId: currentTransfer.toSectionId,
                date: new Date().toISOString(),
                description: `Transfer received from ${fromSectionName}`,
                amount: currentTransfer.amount,
                type: 'income',
                status: 'approved',
                createdBy: 'system',
            };
            mockTransactions.unshift(incomeForReceiver);
            logActivity(admin, `Approved Transfer`, `Approved transfer of ${currentTransfer.amount} from ${fromSectionName} to ${toSectionName}`);
        } else { // 'rejected'
             const refundForSender: Transaction = {
                id: `t${Date.now()}`,
                sectionId: currentTransfer.fromSectionId,
                date: new Date().toISOString(),
                description: `Rejected transfer to ${toSectionName} - funds returned`,
                amount: currentTransfer.amount,
                type: 'income',
                status: 'approved',
                createdBy: 'system',
            };
            mockTransactions.unshift(refundForSender);
            logActivity(admin, `Rejected Transfer`, `Rejected transfer of ${currentTransfer.amount} from ${fromSectionName} to ${toSectionName}`);
        }

        // 3. Notify the original sender and the receiving manager
        addNotification(
            currentTransfer.initiatedBy,
            `Your transfer of ${formatCurrency(currentTransfer.amount)} to ${toSectionName} was ${action} by an admin.`
        );
        const toSection = mockSections.find(s => s.id === currentTransfer.toSectionId);
        if (toSection && toSection.managerId) {
             addNotification(
                toSection.managerId,
                `A transfer of ${formatCurrency(currentTransfer.amount)} from ${fromSectionName} was ${action} by an admin.`
            );
        }
        
        return currentTransfer;
    },
    
    // Activity Log
    getActivityLog: async () => mockActivityLog,
    
    // User Management
    getUsers: async () => mockUsers,
    addUser: async (email: string, password: string, sectionId: string) => {
        const newUser: User = {
            id: `user${Date.now()}`,
            email,
            password,
            sectionId,
            name: `${mockSections.find(s => s.id === sectionId)?.name || 'New'} Manager`,
            role: 'user',
            status: 'active',
        };
        mockUsers.push(newUser);
        
        // Update Section Manager ID
        if (sectionId) {
            const section = mockSections.find(s => s.id === sectionId);
            if (section) {
                section.managerId = newUser.id;
            }
        }

        return newUser;
    },
    updateUser: async (userId: string, updates: Partial<Pick<User, 'name' | 'role' | 'sectionId' | 'password'>>, adminUser: User) => {
        const userIndex = mockUsers.findIndex(u => u.id === userId);
        if (userIndex > -1) {
            const oldUser = mockUsers[userIndex];
            const updatedUser = { ...oldUser };

            if (updates.name) updatedUser.name = updates.name;
            if (updates.role) updatedUser.role = updates.role;

            if (updates.password) {
                updatedUser.password = updates.password;
            }
            
            const oldSectionId = oldUser.sectionId;
            let newSectionId = updates.sectionId;

            if (updates.role === 'admin') {
                updatedUser.sectionId = undefined;
                newSectionId = undefined;
            } else {
                updatedUser.sectionId = updates.sectionId;
            }
            
            mockUsers[userIndex] = updatedUser;

            // Sync Section Manager IDs
            
            // 1. If user was removed from an old section, clear that section's manager
            if (oldSectionId && oldSectionId !== newSectionId) {
                const oldSection = mockSections.find(s => s.id === oldSectionId);
                // Only clear if this user was indeed the manager
                if (oldSection && oldSection.managerId === userId) {
                    oldSection.managerId = '';
                }
            }

            // 2. If user is assigned to a new section, update that section's manager
            if (newSectionId) {
                const newSection = mockSections.find(s => s.id === newSectionId);
                if (newSection) {
                    newSection.managerId = userId;
                }
            }

            logActivity(adminUser, 'Updated User', `Updated details for user ${mockUsers[userIndex].email}`);
            return mockUsers[userIndex];
        }
        return null;
    },
    toggleUserStatus: async (userId: string, adminUser: User) => {
        const userIndex = mockUsers.findIndex(u => u.id === userId);
        if (userIndex > -1) {
            const newStatus = mockUsers[userIndex].status === 'active' ? 'inactive' : 'active';
            mockUsers[userIndex].status = newStatus;
            logActivity(adminUser, 'Toggled User Status', `Set status of user ${mockUsers[userIndex].email} to ${newStatus}`);
            return mockUsers[userIndex];
        }
        return null;
    },

    // Section Management
    getSections: async () => mockSections,
    addSection: async (name: string, adminUser: User) => {
        const newSection: Section = {
            id: name.toLowerCase().replace(/\s/g, '_'),
            name,
            managerId: '', // Initially unassigned
        };
        mockSections.push(newSection);
        logActivity(adminUser, 'Created Section', `Created new section: ${name}`);
        return newSection;
    },
    updateSection: async (id: string, name: string, adminUser: User) => {
        const section = mockSections.find(s => s.id === id);
        if (section) {
            section.name = name;
            logActivity(adminUser, 'Updated Section', `Updated section ${id} to name: ${name}`);
        }
        return section;
    },
    deleteSection: async (id: string, adminUser: User) => {
        const sectionName = mockSections.find(s => s.id === id)?.name || id;
        mockSections = mockSections.filter(s => s.id !== id);
        // Also un-assign users from this section
        mockUsers.forEach(u => {
            if (u.sectionId === id) {
                u.sectionId = undefined;
            }
        });
        logActivity(adminUser, 'Deleted Section', `Deleted section: ${sectionName}`);
        return true;
    },

    // Notifications
    getNotifications: async (userId: string) => {
        const targetId = mockUsers.find(u=>u.id === userId)?.role === 'admin' ? 'admin' : userId;
        return mockNotifications.filter(n => n.userId === targetId).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    },
    markNotificationsAsRead: async (userId: string) => {
        const targetId = mockUsers.find(u=>u.id === userId)?.role === 'admin' ? 'admin' : userId;
        mockNotifications.forEach(n => {
            if (n.userId === targetId) {
                n.isRead = true;
            }
        });
        return true;
    },
};