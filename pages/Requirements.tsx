import React, { useState } from 'react';
import { CheckSquare, Plus, Edit, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Requirement } from '../types';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ConfirmationModal from '../components/ConfirmationModal';
import RequirementForm from '../components/RequirementForm';

const Requirements: React.FC = () => {
  const { state, dispatch } = useData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRequirement, setEditingRequirement] = useState<Requirement | null>(null);
  const [deletingRequirement, setDeletingRequirement] = useState<Requirement | null>(null);

  const openEditModal = (requirement: Requirement) => {
    setEditingRequirement(requirement);
    setIsModalOpen(true);
  }
    
  const closeModal = () => {
    setEditingRequirement(null);
    setIsModalOpen(false);
  }

  const confirmDelete = () => {
    if (deletingRequirement) {
        dispatch({ type: 'DELETE_REQUIREMENT', payload: deletingRequirement.id });
        setDeletingRequirement(null);
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Requirements</h1>
        <Button onClick={() => setIsModalOpen(true)}>
            <Plus size={18} />
            Create Requirement
        </Button>
      </div>
      {state.requirements.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-lg shadow">
            <CheckSquare size={64} className="mx-auto text-gray-400" />
            <h2 className="mt-4 text-xl font-semibold text-gray-700 dark:text-gray-200">No Requirements Defined</h2>
            <p className="mt-2 text-gray-500 dark:text-gray-400">Add product requirements to track test coverage and ensure quality.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Priority</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {state.requirements.map(r => (
                    <tr key={r.id}>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{r.title}</td>
                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-300">{r.status}</td>
                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-300">{r.priority}</td>
                        <td className="px-6 py-4 text-right text-sm">
                            <button onClick={() => openEditModal(r)} className="text-indigo-600 hover:text-indigo-900 p-2"><Edit size={16}/></button>
                            <button onClick={() => setDeletingRequirement(r)} className="text-red-600 hover:text-red-900 p-2"><Trash2 size={16}/></button>
                        </td>
                    </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingRequirement ? 'Edit Requirement' : 'Create Requirement'}>
          <RequirementForm 
            requirement={editingRequirement} 
            onDone={closeModal}
            projects={state.projects}
          />
      </Modal>
      
      <ConfirmationModal 
          isOpen={!!deletingRequirement}
          onClose={() => setDeletingRequirement(null)}
          onConfirm={confirmDelete}
          title="Delete Requirement"
          message={`Are you sure you want to delete the requirement "${deletingRequirement?.title}"?`}
      />
    </div>
  );
};

export default Requirements;