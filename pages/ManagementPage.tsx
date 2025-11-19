
import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import { firebaseService } from '../services/firebaseService';
import type { User, Section, UserRole } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { PlusIcon, PencilSquareIcon, TrashIcon, LockClosedIcon, UserIcon, BriefcaseIcon, LockOpenIcon } from '@heroicons/react/24/solid';

const inputStyle = "mt-1 block w-full px-4 py-3 text-base text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-colors";

const UsersManagement: React.FC<{ sections: Section[]; refreshSections: () => void }> = ({ sections, refreshSections }) => {
    const { user: adminUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    // State for new user form
    const [newUserEmail, setNewUserEmail] = useState('');
    const [newUserPassword, setNewUserPassword] = useState('');
    const [newUserSectionId, setNewUserSectionId] = useState('');
    const [newUserRole, setNewUserRole] = useState<UserRole>('user');
    
    // State for edit user form
    const [editUserName, setEditUserName] = useState('');
    const [editUserSectionId, setEditUserSectionId] = useState('');
    const [editUserRole, setEditUserRole] = useState<UserRole>('user');
    const [editUserPassword, setEditUserPassword] = useState('');

    const fetchUsers = async () => {
        const data = await firebaseService.getUsers();
        setUsers(data);
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // Ensure default section is set when sections load or modal opens
    useEffect(() => {
        if (sections.length > 0 && !newUserSectionId) {
            setNewUserSectionId(sections[0].id);
        }
    }, [sections, newUserSectionId]);

    const handleAddUser = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Fallback: Use the first section ID if the state is empty but sections exist
        const finalSectionId = newUserSectionId || (sections.length > 0 ? sections[0].id : '');

        if (!newUserEmail || !newUserPassword || !adminUser) return;
        if (newUserRole === 'user' && !finalSectionId) {
            alert("Please assign a section to the user.");
            return;
        }
        
        await firebaseService.addUser(newUserEmail, newUserPassword, newUserRole === 'user' ? finalSectionId : '');
        fetchUsers();
        refreshSections(); // Update sections table to show manager ID
        setIsAddModalOpen(false);
        setNewUserEmail('');
        setNewUserPassword('');
        setNewUserRole('user');
    };

    const openModalForEditUser = (user: User) => {
        setEditingUser(user);
        setEditUserName(user.name);
        
        // Use existing section or default to first available if null (and switching to user role)
        setEditUserSectionId(user.sectionId || (sections.length > 0 ? sections[0].id : ''));
        
        setEditUserRole(user.role);
        setEditUserPassword(''); // Always clear password on open
        setIsEditModalOpen(true);
    };
    
    const handleUpdateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser || !adminUser) return;

        // Fallback logic similar to Add User
        const finalSectionId = editUserSectionId || (sections.length > 0 ? sections[0].id : '');

        if (editUserRole === 'user' && !finalSectionId) {
            alert("Please assign a section to the user.");
            return;
        }
    
        const updates: Partial<Pick<User, 'name' | 'role' | 'sectionId' | 'password'>> = {
            name: editUserName,
            role: editUserRole,
            sectionId: editUserRole === 'user' ? finalSectionId : undefined,
        };

        if(editUserPassword) {
            updates.password = editUserPassword;
        }

        await firebaseService.updateUser(editingUser.id, updates, adminUser);
    
        fetchUsers();
        refreshSections(); // Update sections table to show manager ID
        setIsEditModalOpen(false);
        setEditingUser(null);
    };
    
    const handleToggleUserStatus = async (user: User) => {
        if (!adminUser || user.role === 'admin') return;
        const action = user.status === 'active' ? 'deactivate' : 'activate';
        if (window.confirm(`Are you sure you want to ${action} this user?`)) {
            await firebaseService.toggleUserStatus(user.id, adminUser);
            fetchUsers();
        }
    };

    return (
        <Card>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center">
                    <UserIcon className="h-5 w-5 mr-2 text-sky-600"/> Manage Users
                </h3>
                <button onClick={() => setIsAddModalOpen(true)} className="w-full sm:w-auto px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 flex items-center justify-center shadow-sm transition-colors">
                    <PlusIcon className="h-5 w-5 mr-2"/>
                    Add New User
                </button>
            </div>

            {/* Mobile Card View */}
            <div className="block md:hidden space-y-4">
                {users.map(user => (
                    <div key={user.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center text-sky-600 dark:text-sky-400">
                                    <span className="font-bold text-lg">{user.name.charAt(0)}</span>
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900 dark:text-white text-base">{user.name}</h4>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
                                </div>
                            </div>
                            <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full ${user.status === 'active' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-red-100 text-red-700 border border-red-200'}`}>
                                {user.status}
                            </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                            <div className="bg-gray-50 dark:bg-gray-700/30 p-2 rounded-lg">
                                <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Role</p>
                                <p className="font-medium text-gray-800 dark:text-gray-200 capitalize">{user.role}</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-700/30 p-2 rounded-lg">
                                <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Section</p>
                                <p className="font-medium text-gray-800 dark:text-gray-200">{sections.find(s => s.id === user.sectionId)?.name || 'N/A'}</p>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={() => openModalForEditUser(user)} 
                                disabled={user.role === 'admin' && user.id !== adminUser?.id}
                                className="flex-1 flex items-center justify-center py-2 px-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                            >
                                <PencilSquareIcon className="h-4 w-4 mr-1.5"/> Edit
                            </button>
                            <button 
                                onClick={() => handleToggleUserStatus(user)} 
                                disabled={user.role === 'admin'}
                                className={`flex-1 flex items-center justify-center py-2 px-3 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                                    user.status === 'active' 
                                    ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400' 
                                    : 'bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400'
                                }`}
                            >
                                {user.status === 'active' ? <><LockClosedIcon className="h-4 w-4 mr-1.5"/> Deactivate</> : <><LockOpenIcon className="h-4 w-4 mr-1.5"/> Activate</>}
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Role</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Section</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {users.map(user => (
                            <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 dark:text-white">{user.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{user.email}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">{user.role}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{sections.find(s => s.id === user.sectionId)?.name || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-bold rounded-full capitalize ${user.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>
                                        {user.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-3">
                                    <button onClick={() => openModalForEditUser(user)} className="text-sky-600 hover:text-sky-900 disabled:text-gray-400 dark:disabled:text-gray-600 font-semibold" disabled={user.role === 'admin' && user.id !== adminUser?.id}>Edit</button>
                                    <button onClick={() => handleToggleUserStatus(user)} className={`font-semibold ${user.status === 'active' ? 'text-red-600 hover:text-red-900 disabled:text-gray-400 dark:disabled:text-gray-600' : 'text-green-600 hover:text-green-900'}`} disabled={user.role === 'admin'}>
                                        {user.status === 'active' ? 'Deactivate' : 'Activate'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

             <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add New User">
                <form onSubmit={handleAddUser} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">User's Email</label>
                        <input type="email" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} required className={inputStyle} placeholder="email@example.com"/>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
                        <input type="password" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} required className={inputStyle} placeholder="••••••••"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">User Role</label>
                        <select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value as UserRole)} className={inputStyle}>
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    {newUserRole === 'user' && (
                         <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Assign Section</label>
                            <select value={newUserSectionId} onChange={(e) => setNewUserSectionId(e.target.value)} className={inputStyle}>
                                {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="flex justify-end space-x-2 pt-4">
                        <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Add User</button>
                    </div>
                </form>
            </Modal>
             <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit User">
                <form onSubmit={handleUpdateUser} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email (Read-only)</label>
                        <input type="email" value={editingUser?.email || ''} readOnly className={`${inputStyle} bg-gray-100 dark:bg-gray-600 dark:text-gray-400 cursor-not-allowed`}/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">User's Name</label>
                        <input type="text" value={editUserName} onChange={(e) => setEditUserName(e.target.value)} required className={inputStyle}/>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">User Role</label>
                        <select value={editUserRole} onChange={(e) => setEditUserRole(e.target.value as UserRole)} className={inputStyle}>
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    {editUserRole === 'user' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Assign Section</label>
                            <select value={editUserSectionId} onChange={(e) => setEditUserSectionId(e.target.value)} className={inputStyle}>
                                {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    )}
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Set New Password</label>
                        <input 
                            type="password" 
                            value={editUserPassword} 
                            onChange={(e) => setEditUserPassword(e.target.value)} 
                            placeholder="Leave blank to keep current password"
                            className={inputStyle}/>
                    </div>
                    <div className="flex justify-end space-x-2 pt-4">
                        <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Update User</button>
                    </div>
                </form>
            </Modal>
        </Card>
    );
};

const SectionsManagement: React.FC<{ sections: Section[], refreshSections: () => void }> = ({ sections, refreshSections }) => {
    const { user: adminUser } = useAuth();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [sectionName, setSectionName] = useState('');
    const [editingSection, setEditingSection] = useState<Section | null>(null);

    const openModalForCreate = () => {
        setEditingSection(null);
        setSectionName('');
        setIsModalOpen(true);
    };

    const openModalForEdit = (section: Section) => {
        setEditingSection(section);
        setSectionName(section.name);
        setIsModalOpen(true);
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!sectionName || !adminUser) return;

        if (editingSection) {
            await firebaseService.updateSection(editingSection.id, sectionName, adminUser);
        } else {
            await firebaseService.addSection(sectionName, adminUser);
        }
        refreshSections();
        setIsModalOpen(false);
    };

    const handleDelete = async (sectionId: string) => {
        if (window.confirm('Are you sure you want to delete this section? This action cannot be undone.') && adminUser) {
            await firebaseService.deleteSection(sectionId, adminUser);
            refreshSections();
        }
    };

    return (
        <Card>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center">
                    <BriefcaseIcon className="h-5 w-5 mr-2 text-sky-600"/> Manage Sections
                </h3>
                <button onClick={openModalForCreate} className="w-full sm:w-auto px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 flex items-center justify-center shadow-sm transition-colors">
                    <PlusIcon className="h-5 w-5 mr-2"/>
                    Create New Section
                </button>
            </div>

            {/* Mobile Card View */}
            <div className="block md:hidden space-y-4">
                {sections.map(section => (
                    <div key={section.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                         <div className="flex justify-between items-center mb-3">
                            <h4 className="font-bold text-gray-900 dark:text-white text-lg">{section.name}</h4>
                            <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                ID: {section.id}
                            </span>
                        </div>
                        <div className="mb-4">
                            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mb-1">Manager ID</p>
                            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-700/30 p-2 rounded-md">
                                {section.managerId || <span className="text-gray-400 italic">Unassigned</span>}
                            </p>
                        </div>
                        <div className="flex gap-3">
                             <button onClick={() => openModalForEdit(section)} className="flex-1 flex items-center justify-center py-2 px-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                                <PencilSquareIcon className="h-4 w-4 mr-1.5"/> Edit
                            </button>
                            <button onClick={() => handleDelete(section.id)} className="flex-1 flex items-center justify-center py-2 px-3 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 rounded-lg text-sm font-medium transition-colors">
                                <TrashIcon className="h-4 w-4 mr-1.5"/> Delete
                            </button>
                        </div>
                    </div>
                ))}
            </div>

             {/* Desktop Table View */}
             <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Section Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Manager ID</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {sections.map(section => (
                            <tr key={section.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 dark:text-white">{section.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{section.managerId || <span className="italic text-gray-400">Unassigned</span>}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-3">
                                    <button onClick={() => openModalForEdit(section)} className="text-sky-600 hover:text-sky-900 font-semibold">Edit</button>
                                    <button onClick={() => handleDelete(section.id)} className="text-red-600 hover:text-red-900 font-semibold">Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingSection ? 'Edit Section' : 'Create New Section'}>
                <form onSubmit={handleFormSubmit} className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Section Name</label>
                        <input type="text" value={sectionName} onChange={(e) => setSectionName(e.target.value)} required className={inputStyle} placeholder="e.g. Logistics"/>
                    </div>
                     <div className="flex justify-end space-x-2 pt-4">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-500">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Save</button>
                    </div>
                </form>
            </Modal>
        </Card>
    );
};

const ManagementPage: React.FC = () => {
    const [sections, setSections] = useState<Section[]>([]);
    
    const fetchSections = async () => {
        const data = await firebaseService.getSections();
        setSections(data);
    };
    
    useEffect(() => {
        fetchSections();
    }, []);

    return (
        <div className="space-y-6 pb-20 sm:pb-0">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">System Management</h2>
            <SectionsManagement sections={sections} refreshSections={fetchSections}/>
            <UsersManagement sections={sections} refreshSections={fetchSections} />
        </div>
    );
};

export default ManagementPage;
