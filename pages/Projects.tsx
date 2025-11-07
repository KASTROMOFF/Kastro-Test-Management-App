import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Plus, MoreVertical, Edit, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Project } from '../types';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ProjectForm from '../components/ProjectForm';
import ConfirmationModal from '../components/ConfirmationModal';

const Projects: React.FC = () => {
    const { state, dispatch } = useData();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [deletingProject, setDeletingProject] = useState<Project | null>(null);
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

    const handleEdit = (project: Project) => {
        setEditingProject(project);
        setIsModalOpen(true);
        setActiveDropdown(null);
    };

    const handleDelete = (project: Project) => {
        setDeletingProject(project);
        setActiveDropdown(null);
    };

    const confirmDelete = () => {
        if (deletingProject) {
            dispatch({ type: 'DELETE_PROJECT', payload: deletingProject.id });
            setDeletingProject(null);
        }
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingProject(null);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-text-primary">Projects</h1>
                <Button onClick={() => setIsModalOpen(true)}>
                    <Plus size={18} />
                    Create Project
                </Button>
            </div>

            {state.projects.length === 0 ? (
                <div className="text-center py-20 bg-surface rounded-lg border border-gray-200">
                    <Briefcase size={64} className="mx-auto text-gray-400" />
                    <h2 className="mt-4 text-xl font-semibold text-text-primary">No Projects Yet</h2>
                    <p className="mt-2 text-text-secondary">Get started by creating your first project.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {state.projects.map(project => (
                        <div key={project.id} className="bg-surface border border-gray-200 shadow-sm rounded-lg p-6 flex flex-col justify-between">
                            <div>
                                <div className="flex justify-between items-start">
                                    <Link to={`/projects/${project.id}`} className="text-xl font-semibold text-primary hover:underline">{project.name}</Link>
                                    <div className="relative">
                                        <button onClick={() => setActiveDropdown(activeDropdown === project.id ? null : project.id)} className="text-gray-500 hover:text-gray-700">
                                            <MoreVertical size={20} />
                                        </button>
                                        {activeDropdown === project.id && (
                                            <div className="absolute right-0 mt-2 w-48 bg-surface rounded-md shadow-lg z-10 border border-gray-200">
                                                <button onClick={() => handleEdit(project)} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-text-primary hover:bg-gray-100">
                                                    <Edit size={14} /> Edit
                                                </button>
                                                <button onClick={() => handleDelete(project)} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-gray-100">
                                                    <Trash2 size={14} /> Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <p className="text-text-secondary mt-2">{project.description}</p>
                            </div>
                            <div className="mt-4 text-sm text-text-secondary">
                                {project.sections.length} sections, {project.sections.reduce((acc, s) => acc + s.testCases.length, 0)} test cases
                            </div>
                        </div>
                    ))}
                </div>
            )}
            
            <Modal isOpen={isModalOpen} onClose={closeModal} title={editingProject ? 'Edit Project' : 'Create Project'}>
                <ProjectForm project={editingProject} onDone={closeModal} />
            </Modal>

            <ConfirmationModal
                isOpen={!!deletingProject}
                onClose={() => setDeletingProject(null)}
                onConfirm={confirmDelete}
                title="Delete Project"
                message={`Are you sure you want to delete the project "${deletingProject?.name}"? This action cannot be undone.`}
            />
        </div>
    );
};

export default Projects;