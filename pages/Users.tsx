

import React, { useState } from 'react';
import { Users as UsersIcon, Plus, Edit, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { User, UserRole, UserStatus } from '../types';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ConfirmationModal from '../components/ConfirmationModal';

const UserForm: React.FC<{ user: User | null, onDone: () => void }> = ({ user, onDone }) => {
    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [role, setRole] = useState(user?.role || UserRole.Tester);
    const { dispatch } = useData();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !email.trim()) return;

        if (user) {
            dispatch({ type: 'UPDATE_USER', payload: { ...user, name, email, role } });
        } else {
            const newUser: User = {
                id: `USR-${Date.now()}`,
                name,
                email,
                role,
                status: UserStatus.Active,
                createdAt: new Date().toISOString()
            };
            dispatch({ type: 'ADD_USER', payload: newUser });
        }
        onDone();
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium">Full Name *</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="mt-1 input-field" />
            </div>
             <div>
                <label className="block text-sm font-medium">Email *</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1 input-field" />
            </div>
            <div>
                <label className="block text-sm font-medium">Role</label>
                <select value={role} onChange={e => setRole(e.target.value as UserRole)} className="mt-1 input-field">
                    {Object.values(UserRole).map(r => <option key={r} value={r}>{r}</option>)}
                </select>
            </div>
            <div className="flex justify-end gap-4">
                <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
                <Button type="submit">{user ? 'Save Changes' : 'Invite User'}</Button>
            </div>
            <style>{`.input-field { display: block; width: 100%; padding: 0.5rem 0.75rem; background-color: white; border: 1px solid #D1D5DB; border-radius: 0.375rem; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); outline: none; } .dark .input-field { background-color: #374151; border-color: #4B5563; color: white; } .input-field:focus { ring: 1px; ring-color: #3B82F6; border-color: #3B82F6; }`}</style>
        </form>
    )
}

const Users: React.FC = () => {
    const { state, dispatch } = useData();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [deletingUser, setDeletingUser] = useState<User | null>(null);

    const openEditModal = (user: User) => {
        setEditingUser(user);
        setIsModalOpen(true);
    }
    
    const closeModal = () => {
        setEditingUser(null);
        setIsModalOpen(false);
    }

    const confirmDelete = () => {
        if (deletingUser) {
            dispatch({ type: 'DELETE_USER', payload: deletingUser.id });
            setDeletingUser(null);
        }
    }
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">User Management</h1>
        <Button onClick={() => setIsModalOpen(true)}>
            <Plus size={18} />
            Invite User
        </Button>
      </div>
      {state.users.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-lg shadow">
            <UsersIcon size={64} className="mx-auto text-gray-400" />
            <h2 className="mt-4 text-xl font-semibold text-gray-700 dark:text-gray-200">No Users Found</h2>
            <p className="mt-2 text-gray-500 dark:text-gray-400">Invite your team members to start collaborating.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Role</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {state.users.map(u => (
                        <tr key={u.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{u.name}</td>
                             <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{u.email}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{u.role}</td>
                             <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{u.status}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                <button onClick={() => openEditModal(u)} className="text-indigo-600 hover:text-indigo-900 p-2"><Edit size={16}/></button>
                                <button onClick={() => setDeletingUser(u)} className="text-red-600 hover:text-red-900 p-2"><Trash2 size={16}/></button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
          </div>
        </div>
      )}
       <Modal isOpen={isModalOpen} onClose={closeModal} title={editingUser ? 'Edit User' : 'Invite User'}>
            <UserForm user={editingUser} onDone={closeModal} />
        </Modal>
        
        <ConfirmationModal 
            isOpen={!!deletingUser}
            onClose={() => setDeletingUser(null)}
            onConfirm={confirmDelete}
            title="Delete User"
            message={`Are you sure you want to remove the user "${deletingUser?.name}"?`}
        />
    </div>
  );
};

export default Users;