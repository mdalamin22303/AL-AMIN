
import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/solid';
import { DashboardIcon, TransactionsIcon, ReportsIcon, ManagementIcon, ActivityLogIcon, ProfileIcon, LogoutIcon, BellIcon } from './icons';
import type { Notification } from '../types';
import { firebaseService } from '../services/firebaseService';

interface NavItem {
    to: string;
    label: string;
    icon: React.ElementType;
    adminOnly: boolean;
}

const navItems: NavItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: DashboardIcon, adminOnly: false },
    { to: "/transactions", label: "Transactions", icon: TransactionsIcon, adminOnly: false },
    { to: "/reports", label: "Reports", icon: ReportsIcon, adminOnly: false },
    { to: "/management", label: "Management", icon: ManagementIcon, adminOnly: true },
    { to: "/activity-log", label: "Activity Log", icon: ActivityLogIcon, adminOnly: true },
    { to: "/profile", label: "Profile", icon: ProfileIcon, adminOnly: false },
];

const Sidebar: React.FC<{ isOpen: boolean; toggleSidebar: () => void }> = ({ isOpen, toggleSidebar }) => {
    const { user, logout } = useAuth();

    const activeLinkClass = "bg-sky-700 text-white";
    const inactiveLinkClass = "text-sky-100 hover:bg-sky-600 hover:text-white";

    const filteredNavItems = navItems.filter(item => !item.adminOnly || user?.role === 'admin');
    
    return (
        <>
            <div className={`fixed inset-0 z-20 bg-black/50 transition-opacity lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={toggleSidebar}></div>
            <aside className={`fixed top-0 left-0 z-30 h-full w-64 bg-sky-800 text-white flex flex-col transition-transform transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
                <div className="flex items-center justify-between p-4 border-b border-sky-700">
                    <Link to="/dashboard" className="text-2xl font-bold">
                        Finance<span className="text-sky-300">Mgr</span>
                    </Link>
                    <button onClick={toggleSidebar} className="lg:hidden text-white">
                        <XMarkIcon className="h-6 w-6"/>
                    </button>
                </div>
                <nav className="flex-grow mt-4">
                    <ul>
                        {filteredNavItems.map(({ to, label, icon: Icon }) => (
                            <li key={to}>
                                <NavLink
                                    to={to}
                                    onClick={() => { if (isOpen) toggleSidebar(); }}
                                    className={({ isActive }) => `flex items-center p-3 my-1 mx-2 rounded-lg transition-colors ${isActive ? activeLinkClass : inactiveLinkClass}`}
                                >
                                    <Icon className="h-5 w-5 mr-3" />
                                    <span>{label}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="p-4 border-t border-sky-700">
                    <button onClick={logout} className="w-full flex items-center p-3 rounded-lg transition-colors text-sky-100 hover:bg-red-600 hover:text-white">
                        <LogoutIcon className="h-5 w-5 mr-3"/>
                        <span>Logout</span>
                    </button>
                </div>
            </aside>
        </>
    );
};


const Header: React.FC<{ toggleSidebar: () => void }> = ({ toggleSidebar }) => {
    const { user, sections } = useAuth();
    
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isNotificationsOpen, setNotificationsOpen] = useState(false);
    const notificationRef = useRef<HTMLDivElement>(null);

    const unreadCount = notifications.filter(n => !n.isRead).length;

    // Determine title to display in center
    let headerTitle = null;
    if (user?.role === 'admin') {
        headerTitle = "Admin Panel";
    } else if (user?.role === 'user' && user.sectionId) {
        headerTitle = sections.find(s => s.id === user.sectionId)?.name;
    }

    const fetchNotifications = async () => {
        if (user) {
            const data = await firebaseService.getNotifications(user.id);
            setNotifications(data);
        }
    };
    
    useEffect(() => {
        fetchNotifications();
        // A simple polling mechanism for this mock app
        const interval = setInterval(fetchNotifications, 5000); 
        return () => clearInterval(interval);
    }, [user]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
                setNotificationsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [notificationRef]);

    const handleBellClick = async () => {
        setNotificationsOpen(prev => !prev);
        if (!isNotificationsOpen && unreadCount > 0 && user) {
            // Mark as read when opening
            await firebaseService.markNotificationsAsRead(user.id);
            fetchNotifications(); // Refresh to show as read
        }
    };

    return (
        <header className="bg-white dark:bg-gray-800 shadow-md p-4 flex justify-between items-center relative">
            <div className="flex items-center">
                <button onClick={toggleSidebar} className="text-gray-600 dark:text-gray-300 lg:hidden">
                    <Bars3Icon className="h-6 w-6" />
                </button>
            </div>
            
            {/* Dynamic Title (Centered) */}
            {headerTitle && (
                <div className="absolute left-1/2 transform -translate-x-1/2 text-center pointer-events-none">
                    <h1 className="text-lg font-bold text-sky-700 dark:text-sky-400 uppercase tracking-wider">
                        {headerTitle}
                    </h1>
                </div>
            )}

            <div className="flex items-center z-10">
                <div className="relative" ref={notificationRef}>
                    <button onClick={handleBellClick} className="relative text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white">
                        <BellIcon className="h-6 w-6" />
                        {unreadCount > 0 && (
                             <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center border-2 border-white dark:border-gray-800">{unreadCount}</span>
                        )}
                    </button>
                    {isNotificationsOpen && (
                         <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border dark:border-gray-700 overflow-hidden z-50">
                            <div className="p-3 font-bold text-gray-800 dark:text-white border-b dark:border-gray-700">Notifications</div>
                            <ul className="max-h-96 overflow-y-auto">
                                {notifications.length > 0 ? notifications.map(n => (
                                    <li key={n.id}>
                                        <Link 
                                            to={n.linkTo || '#'}
                                            onClick={() => setNotificationsOpen(false)}
                                            className={`block p-3 border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${!n.isRead ? 'bg-sky-50 dark:bg-sky-900/30' : ''}`}
                                        >
                                            <p className="text-sm text-gray-700 dark:text-gray-300">{n.message}</p>
                                            <p className="text-xs text-gray-400 mt-1">{new Date(n.timestamp).toLocaleString()}</p>
                                        </Link>
                                    </li>
                                )) : <li className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">No new notifications.</li>}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);

    return (
        <div className="min-h-screen flex">
            <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
            <div className="flex-1 flex flex-col lg:ml-64">
                <Header toggleSidebar={toggleSidebar} />
                <main className="flex-1 p-4 sm:p-6 bg-gray-100 dark:bg-gray-900 overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
