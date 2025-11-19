
import React, { useState } from 'react';
import Card from '../components/common/Card';
import { useAuth } from '../contexts/AuthContext';
import { firebaseService } from '../services/firebaseService';
import { 
    EyeIcon, 
    EyeSlashIcon, 
    CheckCircleIcon, 
    XCircleIcon,
    UserCircleIcon,
    EnvelopeIcon,
    BriefcaseIcon,
    KeyIcon,
    ShieldCheckIcon
} from '@heroicons/react/24/solid';

const ProfilePage: React.FC = () => {
    const { user } = useAuth();
    
    // Form State
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    // UI State
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setStatusMessage(null);

        if (newPassword !== confirmPassword) {
            setStatusMessage({ type: 'error', text: "New password and confirm password do not match." });
            return;
        }

        if (newPassword.length < 6) {
             setStatusMessage({ type: 'error', text: "New password must be at least 6 characters long." });
             return;
        }

        setIsLoading(true);
        try {
            const result = await firebaseService.changePassword(user.id, currentPassword, newPassword);
            
            if (result.success) {
                setStatusMessage({ type: 'success', text: result.message });
                // Reset form
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
            } else {
                setStatusMessage({ type: 'error', text: result.message });
            }
        } catch (error) {
            console.error(error);
            setStatusMessage({ type: 'error', text: "An unexpected error occurred." });
        } finally {
            setIsLoading(false);
        }
    };

    const inputStyle = "block w-full pl-10 pr-10 py-3 text-base text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-colors";

    return (
        <div className="pb-20 space-y-8">
            {/* Header Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sky-600 to-indigo-700 p-8 sm:p-10 shadow-xl text-white">
                 {/* Decorative background elements */}
                <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-white opacity-10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-40 h-40 bg-sky-400 opacity-20 rounded-full blur-3xl"></div>
                
                <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-end gap-6">
                    <div className="h-24 w-24 rounded-full bg-white/20 backdrop-blur-md border-4 border-white/10 flex items-center justify-center text-4xl font-bold shadow-2xl text-white">
                        {user?.name.charAt(0)}
                    </div>
                    <div className="text-center sm:text-left flex-1">
                        <h1 className="text-3xl font-bold tracking-tight">{user?.name}</h1>
                        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-sky-100 mt-2 text-sm font-medium">
                             <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                                <BriefcaseIcon className="h-4 w-4" /> {user?.role === 'admin' ? 'Administrator' : 'Section Manager'}
                            </span>
                            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                                <EnvelopeIcon className="h-4 w-4" /> {user?.email}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Account Details */}
                <div className="lg:col-span-1 space-y-6">
                    <Card title="Account Details">
                        <div className="space-y-6">
                            <div className="flex items-start gap-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/30 hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-colors">
                                <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm text-sky-600">
                                    <UserCircleIcon className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Full Name</p>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.name}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/30 hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-colors">
                                <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm text-sky-600">
                                    <EnvelopeIcon className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email Address</p>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.email}</p>
                                </div>
                            </div>

                             <div className="flex items-start gap-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/30 hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-colors">
                                <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm text-sky-600">
                                    <ShieldCheckIcon className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Account Status</p>
                                    <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                                        Active
                                    </span>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right Column: Security Settings */}
                <div className="lg:col-span-2">
                    <Card title="Security Settings">
                         <div className="mb-6">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Manage your password to keep your account secure. We recommend using a strong password that you haven't used elsewhere.
                            </p>
                        </div>

                        <form onSubmit={handleChangePassword} className="space-y-6">
                            {statusMessage && (
                                <div className={`p-4 rounded-xl flex items-start gap-3 ${statusMessage.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300' : 'bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300'}`}>
                                    {statusMessage.type === 'success' ? <CheckCircleIcon className="h-5 w-5 flex-shrink-0 mt-0.5"/> : <XCircleIcon className="h-5 w-5 flex-shrink-0 mt-0.5"/>}
                                    <div>
                                        <p className="text-sm font-bold">{statusMessage.type === 'success' ? 'Success' : 'Error'}</p>
                                        <p className="text-sm mt-0.5 opacity-90">{statusMessage.text}</p>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-5">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Current Password</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <KeyIcon className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input 
                                            type={showCurrentPassword ? "text" : "password"} 
                                            value={currentPassword}
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                            required 
                                            className={inputStyle}
                                            placeholder="Enter current password"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-sky-600 transition-colors"
                                        >
                                            {showCurrentPassword ? <EyeSlashIcon className="h-5 w-5"/> : <EyeIcon className="h-5 w-5"/>}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">New Password</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <KeyIcon className="h-5 w-5 text-gray-400" />
                                            </div>
                                            <input 
                                                type={showNewPassword ? "text" : "password"} 
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                required 
                                                minLength={6}
                                                className={inputStyle}
                                                placeholder="Min 6 characters"
                                            />
                                            <button 
                                                type="button"
                                                onClick={() => setShowNewPassword(!showNewPassword)}
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-sky-600 transition-colors"
                                            >
                                                {showNewPassword ? <EyeSlashIcon className="h-5 w-5"/> : <EyeIcon className="h-5 w-5"/>}
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Confirm Password</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <KeyIcon className="h-5 w-5 text-gray-400" />
                                            </div>
                                            <input 
                                                type={showConfirmPassword ? "text" : "password"} 
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                required 
                                                className={inputStyle}
                                                placeholder="Re-enter new password"
                                            />
                                            <button 
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-sky-600 transition-colors"
                                            >
                                                {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5"/> : <EyeIcon className="h-5 w-5"/>}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-end">
                                <button 
                                    type="submit" 
                                    disabled={isLoading}
                                    className="px-8 py-3 bg-gradient-to-r from-sky-600 to-indigo-600 text-white rounded-xl font-semibold shadow-md hover:shadow-lg hover:from-sky-700 hover:to-indigo-700 disabled:opacity-70 disabled:cursor-not-allowed transition-all transform active:scale-[0.98]"
                                >
                                    {isLoading ? (
                                        <span className="flex items-center gap-2">
                                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Updating...
                                        </span>
                                    ) : 'Update Password'}
                                </button>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
