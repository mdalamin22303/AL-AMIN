
import React, { useState, useMemo, useEffect } from 'react';
import Card from '../components/common/Card';
import { useAuth } from '../contexts/AuthContext';
import { firebaseService } from '../services/firebaseService';
import type { Transaction } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { utils, writeFile } from 'xlsx';
import { DocumentArrowDownIcon, BanknotesIcon, CalendarIcon, FunnelIcon } from '@heroicons/react/24/solid';

const formatCurrency = (amount: number): string => {
    return `৳${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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


const ReportsPage: React.FC = () => {
    const { user, sections } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('general');

    // Filters
    const [dateRange, setDateRange] = useState('this_month');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');
    const [filterSection, setFilterSection] = useState(user?.role === 'admin' ? 'all' : user?.sectionId || '');
    const [employeeNameFilter, setEmployeeNameFilter] = useState('all');

    useEffect(() => {
        const fetchTransactions = async () => {
            setIsLoading(true);
            const data = await firebaseService.getTransactions();
            setTransactions(data);
            setIsLoading(false);
        };
        fetchTransactions();
    }, []);

    const filteredTransactions = useMemo(() => {
        const { start, end } = getDateRange(dateRange, customStart, customEnd);
        return transactions.filter(t => {
            const tDate = new Date(t.date);
            const dateMatch = tDate >= start && tDate <= end;
            const sectionMatch = filterSection === 'all' || t.sectionId === filterSection;
            return dateMatch && sectionMatch;
        });
    }, [transactions, dateRange, customStart, customEnd, filterSection]);
    
    const advanceSalaryTransactions = useMemo(() => {
        return filteredTransactions.filter(t => t.isAdvanceSalary && (employeeNameFilter === 'all' || t.employeeName === employeeNameFilter));
    }, [filteredTransactions, employeeNameFilter]);

    const totalAdvanceSalary = useMemo(() => {
        return advanceSalaryTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    }, [advanceSalaryTransactions]);

    const uniqueEmployeeNames = useMemo(() => {
        const names = new Set(transactions.filter(t => t.isAdvanceSalary && t.employeeName).map(t => t.employeeName!));
        return ['all', ...Array.from(names)];
    }, [transactions]);
    
    const exportToExcel = (data: Transaction[], fileName: string) => {
        const worksheet = utils.json_to_sheet(data.map(tx => ({
            Date: new Date(tx.date).toLocaleDateString(),
            Description: tx.description,
            Section: sections.find(s => s.id === tx.sectionId)?.name || 'N/A',
            Type: tx.type,
            Amount: tx.amount,
            Status: tx.status,
            'Employee Name': tx.employeeName || ''
        })));
        const workbook = utils.book_new();
        utils.book_append_sheet(workbook, worksheet, 'Report');
        writeFile(workbook, `${fileName}.xlsx`);
    };

    const exportToPDF = (data: Transaction[], title: string) => {
        const doc = new jsPDF();
        doc.text(title, 14, 16);
        autoTable(doc, {
            startY: 22,
            head: [['Date', 'Description', 'Section', 'Type', 'Amount', 'Status', 'Employee']],
            body: data.map(tx => [
                new Date(tx.date).toLocaleDateString(),
                tx.description,
                sections.find(s => s.id === tx.sectionId)?.name || 'N/A',
                tx.type,
                formatCurrency(tx.amount),
                tx.status,
                tx.employeeName || ''
            ]),
        });
        doc.save(`${title.replace(/\s/g, '_')}.pdf`);
    };
    
    const inputStyle = "mt-1 block w-full px-4 py-3 text-base text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-colors";

    const renderDataList = (data: Transaction[]) => {
        if (isLoading) return <div className="text-center p-8"><p className="text-gray-500 animate-pulse">Loading report data...</p></div>;
        if (data.length === 0) return <div className="text-center p-8 bg-gray-50 dark:bg-gray-800 rounded-lg border border-dashed border-gray-300"><p className="text-gray-500">No data available for the selected filters.</p></div>;

        return (
            <>
                {/* Mobile Card View */}
                <div className="block md:hidden space-y-4">
                    {data.map(tx => (
                        <div key={tx.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                    <CalendarIcon className="h-4 w-4 text-gray-400"/>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">{new Date(tx.date).toLocaleDateString()}</span>
                                </div>
                                <span className={`text-sm font-bold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                </span>
                            </div>
                            
                            <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-1">{tx.description}</h4>
                            
                            <div className="flex flex-wrap gap-2 mt-3">
                                <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                                    tx.status === 'approved' ? 'bg-green-50 text-green-700 border-green-200' : 
                                    tx.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : 
                                    'bg-yellow-50 text-yellow-700 border-yellow-200'
                                }`}>
                                    {tx.status}
                                </span>
                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 border dark:border-gray-600">
                                    {tx.isAdvanceSalary ? 'Advance' : tx.type}
                                </span>
                                {user?.role === 'admin' && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        {sections.find(s => s.id === tx.sectionId)?.name}
                                    </span>
                                )}
                            </div>
                            
                            {tx.isAdvanceSalary && tx.employeeName && (
                                <div className="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-500">
                                    <span className="font-medium">Employee:</span> {tx.employeeName}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                     <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
                                {user?.role === 'admin' && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Section</th>}
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Type / Employee</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Amount</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {data.map(tx => (
                                 <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{new Date(tx.date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{tx.description}</td>
                                    {user?.role === 'admin' && <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{sections.find(s => s.id === tx.sectionId)?.name}</td>}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">{tx.isAdvanceSalary ? tx.employeeName : tx.type}</td>
                                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(tx.amount)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${tx.status === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : tx.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300'}`}>
                                            {tx.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </>
        );
    };

    return (
        <div className="space-y-6 pb-20 sm:pb-0"> {/* Padding bottom for mobile to avoid overlap if needed */}
             <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                    Reports
                </h2>
             </div>
             
             <Card>
                <div className="flex items-center gap-2 mb-4 text-gray-500 dark:text-gray-400 text-sm font-medium uppercase tracking-wider">
                    <FunnelIcon className="h-4 w-4" /> Filters
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date Range</label>
                        <select value={dateRange} onChange={e => setDateRange(e.target.value)} className={inputStyle}>
                            <option value="this_month">This Month</option>
                            <option value="today">Today</option>
                            <option value="this_week">This Week</option>
                            <option value="last_month">Last Month</option>
                            <option value="custom">Custom</option>
                        </select>
                    </div>
                    {dateRange === 'custom' && (
                         <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
                                <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className={inputStyle} />
                           </div>
                           <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date</label>
                                <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className={inputStyle} />
                           </div>
                        </>
                    )}
                    {user?.role === 'admin' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Section</label>
                            <select value={filterSection} onChange={e => setFilterSection(e.target.value)} className={inputStyle}>
                                <option value="all">All Sections</option>
                                {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    )}
                    {activeTab === 'advance_salary' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Employee Name</label>
                             <select value={employeeNameFilter} onChange={e => setEmployeeNameFilter(e.target.value)} className={inputStyle}>
                                {uniqueEmployeeNames.map(name => <option key={name} value={name}>{name === 'all' ? 'All Employees' : name}</option>)}
                            </select>
                        </div>
                    )}
                </div>
             </Card>

            {/* Modern Tabs */}
            <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="-mb-px flex space-x-8 overflow-x-auto" aria-label="Tabs">
                    <button 
                        onClick={() => setActiveTab('general')} 
                        className={`${activeTab === 'general' ? 'border-sky-500 text-sky-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200'} whitespace-nowrap py-4 px-4 border-b-2 font-medium text-sm transition-colors`}
                    >
                        General Report
                    </button>
                    <button 
                        onClick={() => setActiveTab('advance_salary')} 
                        className={`${activeTab === 'advance_salary' ? 'border-sky-500 text-sky-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200'} whitespace-nowrap py-4 px-4 border-b-2 font-medium text-sm transition-colors`}
                    >
                        Advance Salary Report
                    </button>
                </nav>
            </div>
            
            <Card>
                {activeTab === 'general' && (
                     <>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white">General Report Data</h3>
                            {user?.role === 'admin' && (
                                <div className="flex gap-2 w-full sm:w-auto">
                                    <button onClick={() => exportToExcel(filteredTransactions, 'General_Report')} className="flex-1 sm:flex-none justify-center px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center shadow-sm transition-colors"><DocumentArrowDownIcon className="h-4 w-4 mr-2"/> Excel</button>
                                    <button onClick={() => exportToPDF(filteredTransactions, 'General Report')} className="flex-1 sm:flex-none justify-center px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center shadow-sm transition-colors"><DocumentArrowDownIcon className="h-4 w-4 mr-2"/> PDF</button>
                                </div>
                            )}
                        </div>
                        {renderDataList(filteredTransactions)}
                    </>
                )}
                 {activeTab === 'advance_salary' && (
                     <>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white">Advance Salary Data</h3>
                             {user?.role === 'admin' && (
                                <div className="flex gap-2 w-full sm:w-auto">
                                    <button onClick={() => exportToExcel(advanceSalaryTransactions, 'Advance_Salary_Report')} className="flex-1 sm:flex-none justify-center px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center shadow-sm transition-colors"><DocumentArrowDownIcon className="h-4 w-4 mr-2"/> Excel</button>
                                    <button onClick={() => exportToPDF(advanceSalaryTransactions, 'Advance Salary Report')} className="flex-1 sm:flex-none justify-center px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center shadow-sm transition-colors"><DocumentArrowDownIcon className="h-4 w-4 mr-2"/> PDF</button>
                                </div>
                            )}
                        </div>
                        <div className="mb-6">
                            <div className="bg-gradient-to-r from-sky-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sky-100 text-sm font-medium mb-1">Total Advance Given</p>
                                        <p className="text-3xl font-bold">{formatCurrency(totalAdvanceSalary)}</p>
                                        <p className="text-sky-200 text-xs mt-2">For selected period</p>
                                    </div>
                                    <div className="p-3 bg-white/20 rounded-full backdrop-blur-sm">
                                        <BanknotesIcon className="h-8 w-8 text-white" />
                                    </div>
                                </div>
                            </div>
                        </div>
                        {renderDataList(advanceSalaryTransactions)}
                    </>
                )}
            </Card>
        </div>
    );
};

export default ReportsPage;
