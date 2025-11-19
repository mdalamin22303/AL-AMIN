
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import { useAuth } from '../contexts/AuthContext';
import { firebaseService } from '../services/firebaseService';
import type { Transaction, Section, Transfer, TransactionType } from '../types';
import { ArrowUpCircleIcon, ArrowDownCircleIcon, BanknotesIcon, ClockIcon, CheckCircleIcon, XCircleIcon, PaperAirplaneIcon, PlusIcon, CurrencyDollarIcon } from '@heroicons/react/24/outline';

const formatCurrency = (amount: number): string => {
    return `৳${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// --- FORMS (Copied for use in User Dashboard FABs) ---

const TransactionForm: React.FC<{ onClose: () => void; refreshData: () => void; }> = ({ onClose, refreshData }) => {
    const { user } = useAuth();
    const [type, setType] = useState<TransactionType>('expense');
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [isAdvanceSalary, setIsAdvanceSalary] = useState(false);
    const [employeeName, setEmployeeName] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !user.sectionId) return;

        await firebaseService.addTransaction({
            sectionId: user.sectionId,
            description,
            amount: parseFloat(amount),
            type,
            createdBy: user.id,
            isAdvanceSalary: type === 'expense' && isAdvanceSalary,
            employeeName: type === 'expense' && isAdvanceSalary ? employeeName : undefined,
        }, user);

        refreshData();
        onClose();
    };

    const inputStyle = "mt-1 block w-full px-4 py-3 text-base text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-colors";

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
             <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
                <select value={type} onChange={(e) => setType(e.target.value as TransactionType)} className={inputStyle}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                </select>
            </div>
            {type === 'expense' && (
                 <div className="flex items-center">
                    <input id="isAdvance" type="checkbox" checked={isAdvanceSalary} onChange={(e) => setIsAdvanceSalary(e.target.checked)} className="h-5 w-5 text-sky-600 focus:ring-sky-500 border-gray-300 dark:border-gray-500 rounded dark:bg-gray-900 dark:checked:bg-sky-600"/>
                    <label htmlFor="isAdvance" className="ml-3 block text-sm text-gray-900 dark:text-gray-300">Is this an Advance Salary?</label>
                </div>
            )}
            {type === 'expense' && isAdvanceSalary && (
                 <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Employee Name</label>
                    <input type="text" value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} required className={inputStyle}/>
                </div>
            )}
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} required className={inputStyle}/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Amount</label>
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required min="0.01" step="0.01" className={inputStyle}/>
            </div>
            <div className="flex justify-end space-x-2 pt-4">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Submit</button>
            </div>
        </form>
    );
};


const TransferForm: React.FC<{ onClose: () => void; refreshData: () => void; }> = ({ onClose, refreshData }) => {
    const { user, sections } = useAuth();
    const [toSectionId, setToSectionId] = useState('');
    const [amount, setAmount] = useState('');
    const [reason, setReason] = useState('');

    const availableSections = sections.filter(s => s.id !== user?.sectionId);

    useEffect(() => {
        if (availableSections.length > 0) {
            setToSectionId(availableSections[0].id);
        }
    }, [sections, user]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !user.sectionId || !toSectionId || !reason) return;

        await firebaseService.initiateTransfer(user.sectionId, toSectionId, parseFloat(amount), reason, user);
        refreshData();
        onClose();
    };
    
    const inputStyle = "mt-1 block w-full px-4 py-3 text-base text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-colors";

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Transfer To</label>
                <select value={toSectionId} onChange={(e) => setToSectionId(e.target.value)} className={inputStyle}>
                    {availableSections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Amount</label>
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required min="0.01" step="0.01" className={inputStyle}/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Purpose of Transfer</label>
                <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                    placeholder="e.g., To purchase raw materials, Petty cash advance, etc."
                    rows={3}
                    className={inputStyle}
                />
            </div>
            <div className="flex justify-end space-x-2 pt-4">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Send</button>
            </div>
        </form>
    );
};


// --- DASHBOARD COMPONENTS ---

interface StatCardProps {
    title: string;
    value: string;
    icon: React.ElementType;
    color: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color }) => (
    <Card className="flex items-center">
        <div className={`p-3 rounded-full mr-4 ${color}`}>
            <Icon className="h-8 w-8 text-white" />
        </div>
        <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{title}</p>
            <p className="text-2xl font-bold text-gray-800 dark:text-gray-200">{value}</p>
        </div>
    </Card>
);

const SectionSummary: React.FC<{ section: Section; transactions: Transaction[] }> = ({ section, transactions }) => {
    const sectionTransactions = transactions.filter(t => t.sectionId === section.id);
    const totalIncome = sectionTransactions.filter(t => t.type === 'income' && t.status === 'approved').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = sectionTransactions.filter(t => t.type === 'expense' && t.status === 'approved').reduce((sum, t) => sum + t.amount, 0);
    const cashInHand = totalIncome - totalExpense;

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden mb-6 last:mb-0 transition-all hover:shadow-md">
            {/* Header */}
            <div className="bg-gray-50 dark:bg-gray-700/30 px-6 py-4 border-b border-gray-100 dark:border-gray-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 flex items-center">
                    <span className="w-1.5 h-6 bg-sky-500 rounded-full mr-3"></span>
                    {section.name}
                </h3>
            </div>

            {/* Stats Grid */}
            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                {/* Income */}
                <div className="flex flex-col p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900/30">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Income</span>
                        <ArrowUpCircleIcon className="h-6 w-6 text-emerald-500" />
                    </div>
                    <span className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white tracking-tight truncate">
                        {formatCurrency(totalIncome)}
                    </span>
                </div>

                {/* Expense */}
                <div className="flex flex-col p-4 rounded-2xl bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/30">
                     <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Expense</span>
                        <ArrowDownCircleIcon className="h-6 w-6 text-rose-500" />
                    </div>
                    <span className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white tracking-tight truncate">
                        {formatCurrency(totalExpense)}
                    </span>
                </div>

                {/* Cash in Hand */}
                <div className="flex flex-col p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30">
                     <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Cash In Hand</span>
                        <BanknotesIcon className="h-6 w-6 text-blue-500" />
                    </div>
                    <span className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white tracking-tight truncate">
                        {formatCurrency(cashInHand)}
                    </span>
                </div>
            </div>
        </div>
    );
};

const getDateRange = (rangeKey: string, customStart?: string, customEnd?: string): { start: Date; end: Date } => {
    const now = new Date();
    let start = new Date();
    let end = new Date();

    switch (rangeKey) {
        case 'today':
            start.setHours(0, 0, 0, 0);
            end.setHours(23, 59, 59, 999);
            break;
        case 'this_week':
            start.setDate(now.getDate() - now.getDay());
            start.setHours(0, 0, 0, 0);
            end.setDate(start.getDate() + 6);
            end.setHours(23, 59, 59, 999);
            break;
        case 'this_month':
            start = new Date(now.getFullYear(), now.getMonth(), 1);
            end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            end.setHours(23, 59, 59, 999);
            break;
        case 'last_month':
            start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            end = new Date(now.getFullYear(), now.getMonth(), 0);
            end.setHours(23, 59, 59, 999);
            break;
        case 'custom':
            if (customStart && customEnd) {
                start = new Date(customStart);
                start.setHours(0, 0, 0, 0);
                end = new Date(customEnd);
                end.setHours(23, 59, 59, 999);
            }
            break;
    }
    return { start, end };
};


const AdminDashboard: React.FC<{ transactions: Transaction[], transfers: Transfer[], refreshData: () => void }> = ({ transactions, transfers, refreshData }) => {
    const { user: adminUser } = useAuth();
    const [sections, setSections] = useState<Section[]>([]);
    const [dateRange, setDateRange] = useState('this_month');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');
    
    // State for expense rejection
    const [isExpenseRejectionModalOpen, setIsExpenseRejectionModalOpen] = useState(false);
    const [currentTxId, setCurrentTxId] = useState<string | null>(null);
    const [expenseRejectionReason, setExpenseRejectionReason] = useState('');

    // State for transfer rejection
    const [isTransferRejectionModalOpen, setIsTransferRejectionModalOpen] = useState(false);
    const [currentTransferId, setCurrentTransferId] = useState<string | null>(null);
    const [transferRejectionReason, setTransferRejectionReason] = useState('');

    // State for Admin Cash In
    const [isCashInModalOpen, setIsCashInModalOpen] = useState(false);
    const [targetSectionId, setTargetSectionId] = useState('');
    const [cashInAmount, setCashInAmount] = useState('');
    const [cashInDescription, setCashInDescription] = useState('');

    const filteredTransactions = useMemo(() => {
        if (dateRange === 'all_time') return transactions;
        const { start, end } = getDateRange(dateRange, customStart, customEnd);
        return transactions.filter(t => {
            const tDate = new Date(t.date);
            return tDate >= start && tDate <= end;
        });
    }, [transactions, dateRange, customStart, customEnd]);

    const pendingExpenses = useMemo(() => {
        return transactions
            .filter(t => t.type === 'expense' && t.status === 'pending')
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions]);
    
    const pendingTransfers = useMemo(() => {
        return transfers
            .filter(t => t.status === 'pending')
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transfers]);
    
    useEffect(() => {
        firebaseService.getSections().then(data => {
            setSections(data);
            if (data.length > 0) {
                setTargetSectionId(data[0].id);
            }
        });
    }, []);
    
    const handleExpenseStatusUpdate = async (id: string, status: 'approved' | 'rejected') => {
        if (!adminUser || adminUser.role !== 'admin') return;
        
        if (status === 'rejected') {
            setCurrentTxId(id);
            setIsExpenseRejectionModalOpen(true);
            setExpenseRejectionReason('');
        } else {
            await firebaseService.updateTransactionStatus(id, status, adminUser);
            refreshData();
        }
    };

    const handleConfirmExpenseReject = async () => {
        if (!currentTxId || !adminUser || !expenseRejectionReason) return;
        await firebaseService.updateTransactionStatus(currentTxId, 'rejected', adminUser, expenseRejectionReason);
        setIsExpenseRejectionModalOpen(false);
        setCurrentTxId(null);
        refreshData();
    };

    const handleTransferStatusUpdate = async (id: string, status: 'approved' | 'rejected') => {
        if (!adminUser || adminUser.role !== 'admin') return;

        if (status === 'rejected') {
            setCurrentTransferId(id);
            setIsTransferRejectionModalOpen(true);
            setTransferRejectionReason('');
        } else {
            await firebaseService.resolveTransferByAdmin(id, status, adminUser);
            refreshData();
        }
    };

    const handleConfirmTransferReject = async () => {
        if (!currentTransferId || !adminUser || !transferRejectionReason) return;
        await firebaseService.resolveTransferByAdmin(currentTransferId, 'rejected', adminUser, transferRejectionReason);
        setIsTransferRejectionModalOpen(false);
        setCurrentTransferId(null);
        refreshData();
    };

    const handleAdminCashIn = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!adminUser || !targetSectionId || !cashInAmount || !cashInDescription) return;

        try {
            await firebaseService.adminAddFundsToSection(
                targetSectionId,
                parseFloat(cashInAmount),
                cashInDescription,
                adminUser
            );
            refreshData();
            setIsCashInModalOpen(false);
            setCashInAmount('');
            setCashInDescription('');
        } catch (error) {
            console.error("Failed to add funds:", error);
            alert("Failed to add funds to the section.");
        }
    };

    const totalIncome = filteredTransactions.filter(t => t.type === 'income' && t.status === 'approved').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = filteredTransactions.filter(t => t.type === 'expense' && t.status === 'approved').reduce((sum, t) => sum + t.amount, 0);
    const cashInHand = totalIncome - totalExpense;

    const inputStyle = "mt-1 block w-full px-4 py-3 text-base text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-colors";

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                 <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 sm:mb-0">Admin Dashboard</h2>
                 <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={() => setIsCashInModalOpen(true)} className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-md shadow-sm hover:bg-indigo-700 transition-colors text-sm font-medium">
                        <CurrencyDollarIcon className="h-5 w-5"/>
                        Add Fund
                    </button>
                     <select value={dateRange} onChange={e => setDateRange(e.target.value)} className="block w-full sm:w-auto pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                       <option value="this_month">This Month</option>
                       <option value="today">Today</option>
                       <option value="this_week">This Week</option>
                       <option value="last_month">Last Month</option>
                       <option value="all_time">All Time</option>
                       <option value="custom">Custom</option>
                    </select>
                    {dateRange === 'custom' && (
                        <>
                            <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="block w-full sm:w-auto shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="block w-full sm:w-auto shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                        </>
                     )}
                 </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatCard title="Total Income" value={formatCurrency(totalIncome)} icon={ArrowUpCircleIcon} color="bg-green-500" />
                <StatCard title="Total Approved Expense" value={formatCurrency(totalExpense)} icon={ArrowDownCircleIcon} color="bg-red-500" />
                <StatCard title="Net Flow" value={formatCurrency(cashInHand)} icon={BanknotesIcon} color="bg-sky-500" />
            </div>

            <div className="space-y-4">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200 px-1">Section Summaries</h3>
                {sections.map(section => (
                    <SectionSummary key={section.id} section={section} transactions={filteredTransactions} />
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card title="Pending Expense Approvals">
                    <ul className="space-y-3 max-h-96 overflow-y-auto">
                        {pendingExpenses.length > 0 ? pendingExpenses.map(tx => (
                            <li key={tx.id} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex justify-between items-center">
                                <div>
                                    <p className="font-medium text-gray-800 dark:text-gray-200">{tx.description}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {sections.find(s => s.id === tx.sectionId)?.name || 'Unknown Section'} - <span className="font-bold">{formatCurrency(tx.amount)}</span>
                                    </p>
                                </div>
                                <div className="space-x-2 flex-shrink-0">
                                    <button onClick={() => handleExpenseStatusUpdate(tx.id, 'approved')} className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700">Approve</button>
                                    <button onClick={() => handleExpenseStatusUpdate(tx.id, 'rejected')} className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Reject</button>
                                </div>
                            </li>
                        )) : <p className="text-gray-500 dark:text-gray-400">No pending expenses.</p>}
                    </ul>
                </Card>
                 <Card title="Pending Transfer Approvals">
                    <ul className="space-y-3 max-h-96 overflow-y-auto">
                        {pendingTransfers.length > 0 ? pendingTransfers.map(tr => (
                            <li key={tr.id} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex justify-between items-center">
                                <div>
                                    <p className="font-medium text-gray-800 dark:text-gray-200">
                                        <span className="font-bold">{formatCurrency(tr.amount)}</span> to {sections.find(s => s.id === tr.toSectionId)?.name}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        From: {sections.find(s => s.id === tr.fromSectionId)?.name}
                                    </p>
                                     <p className="text-xs text-gray-400 mt-1 italic">Reason: {tr.reason}</p>
                                </div>
                                 <div className="space-x-2 flex-shrink-0">
                                    <button onClick={() => handleTransferStatusUpdate(tr.id, 'approved')} className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700">Approve</button>
                                    <button onClick={() => handleTransferStatusUpdate(tr.id, 'rejected')} className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Reject</button>
                                </div>
                            </li>
                        )) : <p className="text-gray-500 dark:text-gray-400">No pending transfers.</p>}
                    </ul>
                </Card>
            </div>
             <Modal isOpen={isExpenseRejectionModalOpen} onClose={() => setIsExpenseRejectionModalOpen(false)} title="Reason for Rejection">
                <div className="space-y-4">
                     <textarea rows={3} value={expenseRejectionReason} onChange={(e) => setExpenseRejectionReason(e.target.value)} placeholder="Provide a reason..." className="w-full mt-2 p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                    <div className="flex justify-end space-x-2">
                        <button onClick={() => setIsExpenseRejectionModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                        <button onClick={handleConfirmExpenseReject} disabled={!expenseRejectionReason} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-red-400">Confirm</button>
                    </div>
                </div>
            </Modal>
             <Modal isOpen={isTransferRejectionModalOpen} onClose={() => setIsTransferRejectionModalOpen(false)} title="Reason for Transfer Rejection">
                <div className="space-y-4">
                     <textarea rows={3} value={transferRejectionReason} onChange={(e) => setTransferRejectionReason(e.target.value)} placeholder="Provide a reason..." className="w-full mt-2 p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                    <div className="flex justify-end space-x-2">
                        <button onClick={() => setIsTransferRejectionModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                        <button onClick={handleConfirmTransferReject} disabled={!transferRejectionReason} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-red-400">Confirm</button>
                    </div>
                </div>
            </Modal>
            <Modal isOpen={isCashInModalOpen} onClose={() => setIsCashInModalOpen(false)} title="Add Funds to a Section">
                <form onSubmit={handleAdminCashIn} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Select Section</label>
                        <select value={targetSectionId} onChange={(e) => setTargetSectionId(e.target.value)} className={inputStyle}>
                            {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Amount</label>
                        <input type="number" value={cashInAmount} onChange={(e) => setCashInAmount(e.target.value)} required min="0.01" step="0.01" className={inputStyle} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Reason / Description</label>
                        <textarea
                            value={cashInDescription}
                            onChange={(e) => setCashInDescription(e.target.value)}
                            required
                            placeholder="e.g., Monthly budget allocation"
                            rows={3}
                            className={inputStyle}
                        />
                    </div>
                    <div className="flex justify-end space-x-2 pt-4">
                        <button type="button" onClick={() => setIsCashInModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Add Funds</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

const UserDashboard: React.FC<{ transactions: Transaction[], refreshData: () => void }> = ({ transactions, refreshData }) => {
    const { user } = useAuth();
    const [dateRange, setDateRange] = useState('this_month');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');

    const [isAddEntryModalOpen, setIsAddEntryModalOpen] = useState(false);
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

    const filteredTransactions = useMemo(() => {
        const sectionTransactions = transactions.filter(t => t.sectionId === user?.sectionId);
        
        if (dateRange === 'all_time') return sectionTransactions;
        
        const { start, end } = getDateRange(dateRange, customStart, customEnd);
        return sectionTransactions.filter(t => {
            const tDate = new Date(t.date);
            return tDate >= start && tDate <= end;
        });
    }, [transactions, user, dateRange, customStart, customEnd]);

    const calculateClosingCashInHand = () => {
        if (!user) return 0;
        const allUserTransactions = transactions
            .filter(t => t.sectionId === user.sectionId && t.status === 'approved')
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        const { end } = getDateRange(dateRange, customStart, customEnd);
        
        let cashInHand = 0;
        for (const tx of allUserTransactions) {
            if (new Date(tx.date) <= end) {
                 if(tx.type === 'income') cashInHand += tx.amount;
                 else cashInHand -= tx.amount;
            }
        }
        return cashInHand;
    };
    
    const totalIncome = filteredTransactions.filter(t => t.type === 'income' && t.status === 'approved').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = filteredTransactions.filter(t => t.type === 'expense' && t.status === 'approved').reduce((sum, t) => sum + t.amount, 0);
    const cashInHand = calculateClosingCashInHand();

    const recentTransactions = useMemo(() => {
        return transactions
            .filter(t => t.sectionId === user?.sectionId)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5);
    }, [transactions, user]);
    
    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 sm:mb-0">My Dashboard</h2>
                <div className="flex items-center gap-2">
                     <select value={dateRange} onChange={e => setDateRange(e.target.value)} className="block w-full sm:w-auto pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                       <option value="this_month">This Month</option>
                       <option value="today">Today</option>
                       <option value="this_week">This Week</option>
                       <option value="last_month">Last Month</option>
                       <option value="all_time">All Time</option>
                       <option value="custom">Custom</option>
                    </select>
                    {dateRange === 'custom' && (
                        <>
                            <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="block w-full sm:w-auto shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="block w-full sm:w-auto shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                        </>
                     )}
                 </div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Total Cash In" value={formatCurrency(totalIncome)} icon={ArrowUpCircleIcon} color="bg-green-500" />
                <StatCard title="Total Expense" value={formatCurrency(totalExpense)} icon={ArrowDownCircleIcon} color="bg-red-500" />
                <StatCard title="Cash in Hand" value={formatCurrency(cashInHand)} icon={BanknotesIcon} color="bg-sky-500" />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card title="Recent Transactions">
                    <ul className="space-y-2">
                        {recentTransactions.length > 0 ? recentTransactions.map(tx => (
                            <li key={tx.id} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <div>
                                    <p className="font-medium text-gray-800 dark:text-gray-200">{tx.description}</p>
                                    <p className="text-xs text-gray-400">{new Date(tx.date).toLocaleDateString()}</p>
                                </div>
                                <p className={`font-bold ${tx.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                </p>
                            </li>
                        )) : <p className="text-gray-500 dark:text-gray-400">No recent transactions.</p>}
                    </ul>
                </Card>
            </div>

            {/* Floating Action Buttons */}
            <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-4">
                <button onClick={() => setIsTransferModalOpen(true)} className="flex items-center justify-center w-auto bg-purple-600 text-white rounded-full p-4 shadow-lg hover:bg-purple-700 transition-transform transform hover:scale-105">
                    <PaperAirplaneIcon className="h-6 w-6 mr-2" />
                    <span className="font-semibold pr-2">Cash Transfer</span>
                </button>
                 <button onClick={() => setIsAddEntryModalOpen(true)} className="flex items-center justify-center w-auto bg-sky-600 text-white rounded-full p-4 shadow-lg hover:bg-sky-700 transition-transform transform hover:scale-105">
                    <PlusIcon className="h-6 w-6 mr-2" />
                    <span className="font-semibold pr-2">Add Entry</span>
                </button>
            </div>
            
            <Modal isOpen={isAddEntryModalOpen} onClose={() => setIsAddEntryModalOpen(false)} title="Add New Entry">
                <TransactionForm onClose={() => setIsAddEntryModalOpen(false)} refreshData={refreshData} />
            </Modal>
             <Modal isOpen={isTransferModalOpen} onClose={() => setIsTransferModalOpen(false)} title="Initiate New Transfer">
                <TransferForm onClose={() => setIsTransferModalOpen(false)} refreshData={refreshData} />
            </Modal>
        </div>
    );
};

const DashboardPage: React.FC = () => {
    const { user } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [transfers, setTransfers] = useState<Transfer[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        const [txData, transferData] = await Promise.all([
            firebaseService.getTransactions(),
            firebaseService.getAllTransfers(),
        ]);
        setTransactions([...txData].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setTransfers([...transferData]);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    if (isLoading) {
        return <div className="flex justify-center items-center h-full"><p className="text-gray-500">Loading Dashboard...</p></div>;
    }

    return user?.role === 'admin'
        ? <AdminDashboard transactions={transactions} transfers={transfers} refreshData={fetchData} />
        : <UserDashboard transactions={transactions} refreshData={fetchData} />;
};

export default DashboardPage;
