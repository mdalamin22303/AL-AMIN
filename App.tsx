import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './contexts/AuthContext';
import type { User, Section } from './types';
import { firebaseService } from './services/firebaseService';

import Layout from './components/Layout';
import LoginPage from './components/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import ReportsPage from './pages/ReportsPage';
import ManagementPage from './pages/ManagementPage';
import ActivityLogPage from './pages/ActivityLogPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

const App: React.FC = () => {
    const [user, setUser] = useState<User | null>(null);
    const [sections, setSections] = useState<Section[]>([]);

    const login = useCallback(async (email: string, password: string) => {
        const foundUser = await firebaseService.loginUser(email, password);
        if (foundUser) {
            setUser(foundUser);
            localStorage.setItem('loggedInUser', JSON.stringify(foundUser));
            return true;
        }
        return false;
    }, []);

    const logout = useCallback(() => {
        setUser(null);
        localStorage.removeItem('loggedInUser');
    }, []);

    useEffect(() => {
        try {
            const storedUser = localStorage.getItem('loggedInUser');
            if (storedUser) {
                setUser(JSON.parse(storedUser));
            }
        } catch (error) {
            console.error("Failed to parse user from localStorage", error);
            localStorage.removeItem('loggedInUser');
        }
        
        firebaseService.getSections()
            .then(setSections)
            .catch(error => console.error("Failed to fetch initial sections:", error));

    }, []);

    const authContextValue = useMemo(() => ({
        user,
        sections,
        login,
        logout,
    }), [user, sections, login, logout]);

    const AdminRoutes = () => (
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/management" element={<ManagementPage />} />
            <Route path="/activity-log" element={<ActivityLogPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );

    const UserRoutes = () => (
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );


    return (
        <AuthContext.Provider value={authContextValue}>
            <HashRouter>
                {!user ? (
                    <LoginPage />
                ) : (
                    <Layout>
                        {user.role === 'admin' ? <AdminRoutes /> : <UserRoutes />}
                    </Layout>
                )}
            </HashRouter>
        </AuthContext.Provider>
    );
};

export default App;