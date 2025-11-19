
import React, { useState, useEffect, useMemo } from 'react';
import Card from '../components/common/Card';
import { firebaseService } from '../services/firebaseService';
import type { ActivityLog } from '../types';
import { MagnifyingGlassIcon, FunnelIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon } from '@heroicons/react/24/solid';

const ActivityLogPage: React.FC = () => {
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Filter States
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUser, setSelectedUser] = useState('all');
    const [selectedActionType, setSelectedActionType] = useState('all');
    
    // Pagination States
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    useEffect(() => {
        const fetchLogs = async () => {
            setIsLoading(true);
            const data = await firebaseService.getActivityLog();
            // Ensure newest logs are first
            setLogs(data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
            setIsLoading(false);
        };
        fetchLogs();
    }, []);

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, selectedUser, selectedActionType]);

    // Derived lists for dropdowns
    const uniqueUsers = useMemo(() => {
        const users = new Set(logs.map(log => log.userName));
        return Array.from(users).sort();
    }, [logs]);

    const uniqueActions = useMemo(() => {
        // Extract first word or general category for cleaner filtering if needed, 
        // but for now using exact action strings
        const actions = new Set(logs.map(log => log.action));
        return Array.from(actions).sort();
    }, [logs]);

    // Filter Logic
    const filteredLogs = useMemo(() => {
        return logs.filter(log => {
            const matchesSearch = 
                log.details.toLowerCase().includes(searchQuery.toLowerCase()) || 
                log.action.toLowerCase().includes(searchQuery.toLowerCase());
            
            const matchesUser = selectedUser === 'all' || log.userName === selectedUser;
            
            // Simple substring match for action types to group things like "Approved Expense" and "Approved Transfer"
            const matchesAction = selectedActionType === 'all' || log.action === selectedActionType;

            return matchesSearch && matchesUser && matchesAction;
        });
    }, [logs, searchQuery, selectedUser, selectedActionType]);

    // Pagination Logic
    const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
    const paginatedLogs = filteredLogs.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Helper for styling action badges
    const getActionStyle = (action: string) => {
        const lower = action.toLowerCase();
        if (lower.includes('delete') || lower.includes('reject') || lower.includes('removed')) {
            return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 border-red-200';
        }
        if (lower.includes('approve') || lower.includes('create') || lower.includes('add') || lower.includes('income')) {
            return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border-green-200';
        }
        if (lower.includes('update') || lower.includes('edit') || lower.includes('change')) {
            return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200';
        }
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 border-gray-200';
    };

    const inputStyle = "block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white shadow-sm";

    return (
        <div className="space-y-6 pb-20">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Activity Log</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Monitor system changes and user actions.</p>
                </div>
                <div className="text-sm text-gray-500 bg-white dark:bg-gray-800 px-3 py-1 rounded-full shadow-sm border dark:border-gray-700">
                    Total Records: <span className="font-bold text-sky-600">{filteredLogs.length}</span>
                </div>
            </div>

            <Card>
                {/* Filters Toolbar */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-100 dark:border-gray-700">
                    <div className="relative col-span-1 md:col-span-3 lg:col-span-1">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />
                        </div>
                        <input
                            type="text"
                            placeholder="Search details..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className={`${inputStyle} pl-10`}
                        />
                    </div>
                    
                    <div>
                        <select 
                            value={selectedUser} 
                            onChange={(e) => setSelectedUser(e.target.value)} 
                            className={inputStyle}
                        >
                            <option value="all">All Users</option>
                            {uniqueUsers.map(user => (
                                <option key={user} value={user}>{user}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <select 
                            value={selectedActionType} 
                            onChange={(e) => setSelectedActionType(e.target.value)} 
                            className={inputStyle}
                        >
                            <option value="all">All Actions</option>
                            {uniqueActions.map(action => (
                                <option key={action} value={action}>{action}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-center justify-end lg:justify-start">
                        <button 
                            onClick={() => {setSearchQuery(''); setSelectedUser('all'); setSelectedActionType('all');}}
                            className="text-sm text-red-600 hover:text-red-800 font-medium flex items-center"
                        >
                            <FunnelIcon className="h-4 w-4 mr-1" /> Clear Filters
                        </button>
                    </div>
                </div>

                {/* Content */}
                {isLoading ? (
                    <div className="text-center p-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Loading audit logs...</p>
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="text-center p-12 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
                        <p className="text-gray-500 font-medium">No matching records found.</p>
                        <p className="text-sm text-gray-400 mt-1">Try adjusting your filters.</p>
                    </div>
                ) : (
                    <>
                        {/* Mobile View (Timeline Cards) */}
                        <div className="block md:hidden space-y-4">
                            {paginatedLogs.map(log => (
                                <div key={log.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm relative pl-6">
                                    {/* Timeline line */}
                                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gray-100 dark:bg-gray-700 rounded-l-xl"></div>
                                    
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex items-center gap-2">
                                            <div className="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-xs font-bold ring-2 ring-white dark:ring-gray-800">
                                                {log.userName.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-gray-900 dark:text-white">{log.userName}</p>
                                                <p className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                        <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${getActionStyle(log.action)}`}>
                                            {log.action}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg">
                                        {log.details}
                                    </p>
                                    <div className="mt-2 flex items-center text-xs text-gray-400">
                                        <ClockIcon className="h-3 w-3 mr-1" />
                                        {new Date(log.timestamp).toLocaleTimeString()}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Desktop View (Table) */}
                        <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">User</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Action</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/2">Details</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date & Time</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {paginatedLogs.map(log => (
                                        <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-xs font-bold">
                                                        {log.userName.charAt(0)}
                                                    </div>
                                                    <div className="ml-4">
                                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{log.userName}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full border ${getActionStyle(log.action)}`}>
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-300 break-words">
                                                {log.details}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-gray-700 dark:text-gray-300">{new Date(log.timestamp).toLocaleDateString()}</span>
                                                    <span className="text-xs">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-700 px-4 py-3 sm:px-6 mt-4">
                                <div className="flex flex-1 justify-between sm:hidden">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        Next
                                    </button>
                                </div>
                                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                                    <div>
                                        <p className="text-sm text-gray-700 dark:text-gray-400">
                                            Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredLogs.length)}</span> of <span className="font-medium">{filteredLogs.length}</span> results
                                        </p>
                                    </div>
                                    <div>
                                        <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                                            <button
                                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                                disabled={currentPage === 1}
                                                className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 dark:ring-gray-700 dark:hover:bg-gray-700"
                                            >
                                                <span className="sr-only">Previous</span>
                                                <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
                                            </button>
                                            
                                            {/* Simple Page Numbers - Just showing current/total for simplicity in this mock */}
                                            <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300 focus:outline-offset-0 dark:text-white dark:ring-gray-700">
                                                {currentPage} / {totalPages}
                                            </span>

                                            <button
                                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                                disabled={currentPage === totalPages}
                                                className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 dark:ring-gray-700 dark:hover:bg-gray-700"
                                            >
                                                <span className="sr-only">Next</span>
                                                <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
                                            </button>
                                        </nav>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </Card>
        </div>
    );
};

export default ActivityLogPage;
