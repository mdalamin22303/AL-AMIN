
import React, { useState, useEffect, useMemo } from 'react';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import { useAuth } from '../contexts/AuthContext';
import { firebaseService } from '../services/firebaseService';
import type { Transaction, TransactionType, Transfer } from '../types';
import { PlusIcon, ArrowPathIcon, CheckCircleIcon, XCircleIcon, PaperAirplaneIcon, InboxArrowDownIcon, InformationCircleIcon } from '@heroicons/react/24/solid';

const statusStyles: { [key: string]: string } = {
    pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
    approved: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
};

const formatCurrency = (amount: number): string => {
    return `৳${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// TransactionForm defined inside TransactionsPage to avoid prop drilling and simplify state management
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
        if (!user || !user.sectionId || !reason || !toSectionId) return;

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

const TransactionsPage: React.FC = () => {
    const { user, sections } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    
    // Filters
    const [filterSection, setFilterSection] = useState(user?.role === 'admin' ? 'all' : user?.sectionId || '');
    const [filterStatus, setFilterStatus] = useState('all');
    const [dateRange, setDateRange] = useState('all_time');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');

    const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
    const [currentTxId, setCurrentTxId] = useState<string | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');

    const fetchData = async () => {
        setIsLoading(true);
        const txData = await firebaseService.getTransactions();
        setTransactions([...txData].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setIsLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    const handleRejectClick = (txId: string) => {
        setCurrentTxId(txId);
        setIsRejectionModalOpen(true);
        setRejectionReason('');
    };

    const handleConfirmReject = async () => {
        if (!currentTxId || !user || user.role !== 'admin' || !rejectionReason) return;

        await firebaseService.updateTransactionStatus(currentTxId, 'rejected', user, rejectionReason);
        setIsRejectionModalOpen(false);
        setCurrentTxId(null);
        fetchData();
    };

    const handleStatusUpdate = async (id: string, status: 'approved' | 'rejected') => {
        if (user?.role !== 'admin') return;
        
        if (status === 'rejected') {
            handleRejectClick(id);
        } else {
            await firebaseService.updateTransactionStatus(id, status, user);
            fetchData();
        }
    };

    const filteredTransactions = useMemo(() => {
        let items = transactions;

        // Date filter
        if (dateRange !== 'all_time') {
            const { start, end } = getDateRange(dateRange, customStart, customEnd);
            items = items.filter(t => {
                const tDate = new Date(t.date);
                return tDate >= start && tDate <= end;
            });
        }
        
        // Existing filters
        return items.filter(tx => {
            const sectionMatch = filterSection === 'all' || tx.sectionId === filterSection;
            const statusMatch = filterStatus === 'all' || tx.status === filterStatus;
            
            if (user?.role === 'user') {
                return tx.sectionId === user.sectionId && statusMatch;
            }
            return sectionMatch && statusMatch;
        });
    }, [transactions, filterSection, filterStatus, user, dateRange, customStart, customEnd]);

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

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                 <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 sm:mb-0">Transactions</h2>
            </div>
            
            <Card>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg items-end">
                    {user?.role === 'admin' && (
                        <div className="flex-1">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Section</label>
                            <select value={filterSection} onChange={e => setFilterSection(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                                <option value="all">All Sections</option>
                                {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="flex-1">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                            <option value="all">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                     <div className="flex-1">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Date Range</label>
                        <select value={dateRange} onChange={e => setDateRange(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                           <option value="all_time">All Time</option>
                           <option value="today">Today</option>
                           <option value="this_week">This Week</option>
                           <option value="this_month">This Month</option>
                           <option value="custom">Custom</option>
                        </select>
                    </div>
                     {dateRange === 'custom' && (
                        <>
                           <div className="flex-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</label>
                                <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                           </div>
                           <div className="flex-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">End Date</label>
                                <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                           </div>
                        </>
                     )}
                </div>

                {/* Mobile View (Cards) */}
                <div className="block md:hidden space-y-4">
                    {isLoading ? (
                        <div className="text-center p-4 text-gray-500 dark:text-gray-400">Loading...</div>
                    ) : filteredTransactions.length > 0 ? filteredTransactions.map(tx => (
                        <div key={tx.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex justify-between items-start">
                                <div className="flex-1 pr-2">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs text-gray-500 dark:text-gray-400">{new Date(tx.date).toLocaleDateString()}</span>
                                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full ${statusStyles[tx.status]}`}>
                                            {tx.status}
                                        </span>
                                    </div>
                                    <h3 className="font-bold text-gray-900 dark:text-white text-base mb-1">{tx.description}</h3>
                                    <div className="text-sm text-gray-600 dark:text-gray-300">
                                        {tx.isAdvanceSalary ? (
                                            <span className="flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                                                Advance: {tx.employeeName}
                                            </span>
                                        ) : (
                                            <span className="capitalize flex items-center gap-1">
                                                <span className={`w-1.5 h-1.5 rounded-full ${tx.type === 'income' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                                {tx.type}
                                            </span>
                                        )}
                                    </div>
                                    {user?.role === 'admin' && (
                                        <p className="text-xs text-gray-500 mt-1">Section: {sections.find(s => s.id === tx.sectionId)?.name}</p>
                                    )}
                                </div>
                                <div className={`text-lg font-bold whitespace-nowrap ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                </div>
                            </div>

                            {tx.status === 'rejected' && tx.rejectionReason && (
                                <div className="mt-3 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-100 dark:border-red-900/30">
                                    <p className="text-xs font-bold text-red-700 dark:text-red-400 uppercase mb-1">Rejection Reason</p>
                                    <p className="text-sm text-red-600 dark:text-red-300">{tx.rejectionReason}</p>
                                </div>
                            )}

                            {user?.role === 'admin' && tx.status === 'pending' && tx.type === 'expense' && (
                                <div className="flex gap-3 mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
                                    <button onClick={() => handleStatusUpdate(tx.id, 'approved')} className="flex-1 flex items-center justify-center py-2 px-3 bg-green-600 text-white rounded-lg text-sm font-medium shadow-sm hover:bg-green-700 active:bg-green-800 transition-colors">
                                        <CheckCircleIcon className="h-4 w-4 mr-1.5"/> Approve
                                    </button>
                                    <button onClick={() => handleStatusUpdate(tx.id, 'rejected')} className="flex-1 flex items-center justify-center py-2 px-3 bg-red-600 text-white rounded-lg text-sm font-medium shadow-sm hover:bg-red-700 active:bg-red-800 transition-colors">
                                        <XCircleIcon className="h-4 w-4 mr-1.5"/> Reject
                                    </button>
                                </div>
                            )}
                        </div>
                    )) : (
                        <div className="text-center p-8 bg-gray-50 dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
                            <p className="text-gray-500 dark:text-gray-400">No transactions found.</p>
                        </div>
                    )}
                </div>

                {/* Desktop View (Table) */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                             <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
                                {user?.role === 'admin' && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Section</th>}
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Amount</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Details</th>
                                {user?.role === 'admin' && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>}
                            </tr>
                        </thead>
                         <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {isLoading ? (
                                <tr><td colSpan={user?.role === 'admin' ? 8 : 6} className="text-center p-4">Loading...</td></tr>
                            ) : filteredTransactions.length > 0 ? filteredTransactions.map(tx => (
                                <tr key={tx.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{new Date(tx.date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{tx.description}</td>
                                    {user?.role === 'admin' && <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{sections.find(s => s.id === tx.sectionId)?.name}</td>}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">{tx.type}</td>
                                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(tx.amount)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusStyles[tx.status]}`}>{tx.status}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {tx.status === 'rejected' && tx.rejectionReason && (
                                            <div className="relative group flex items-center justify-center">
                                                <InformationCircleIcon className="h-5 w-5 text-sky-500 cursor-pointer" />
                                                <div className="absolute bottom-full z-10 mb-2 w-64 p-2 bg-gray-800 text-white text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none text-left">
                                                    <strong>Rejection Reason:</strong> {tx.rejectionReason}
                                                </div>
                                            </div>
                                        )}
                                    </td>
                                    {user?.role === 'admin' && tx.status === 'pending' && tx.type === 'expense' && (
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                            <button onClick={() => handleStatusUpdate(tx.id, 'approved')} className="text-green-600 hover:text-green-900">Approve</button>
                                            <button onClick={() => handleStatusUpdate(tx.id, 'rejected')} className="text-red-600 hover:text-red-900">Reject</button>
                                        </td>
                                    )}
                                     {user?.role === 'admin' && (tx.status !== 'pending' || tx.type !== 'expense') && <td className="px-6 py-4"></td>}
                                </tr>
                            )) : (
                                <tr><td colSpan={user?.role === 'admin' ? 8 : 6} className="text-center p-4 text-gray-500 dark:text-gray-400">No transactions found for the selected filters.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Entry">
                <TransactionForm onClose={() => setIsModalOpen(false)} refreshData={fetchData} />
            </Modal>
             <Modal isOpen={isTransferModalOpen} onClose={() => setIsTransferModalOpen(false)} title="Initiate New Transfer">
                <TransferForm onClose={() => setIsTransferModalOpen(false)} refreshData={fetchData} />
            </Modal>
            <Modal isOpen={isRejectionModalOpen} onClose={() => setIsRejectionModalOpen(false)} title="Reason for Rejection">
                <div className="space-y-4">
                    <div>
                        <label htmlFor="rejectionReason" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Please provide a reason for rejecting this expense.
                        </label>
                        <textarea
                            id="rejectionReason"
                            rows={3}
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        />
                    </div>
                     <div className="flex justify-end space-x-2 pt-2">
                        <button type="button" onClick={() => setIsRejectionModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                        <button type="button" onClick={handleConfirmReject} disabled={!rejectionReason} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-red-300 dark:disabled:bg-red-800">Confirm Reject</button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default TransactionsPage;
