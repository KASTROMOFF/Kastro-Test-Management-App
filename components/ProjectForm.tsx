import React, { useState, useEffect } from 'react';
import { Project } from '../types';
import { useData } from '../context/DataContext';
import Button from './ui/Button';

interface ProjectFormProps {
  project: Project | null;
  onDone: () => void;
}

const ProjectForm: React.FC<ProjectFormProps> = ({ project, onDone }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { dispatch } = useData();

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description);
    } else {
      setName('');
      setDescription('');
    }
  }, [project]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (project) {
      const updatedProject: Project = { ...project, name, description };
      dispatch({ type: 'UPDATE_PROJECT', payload: updatedProject });
    } else {
      const newProject: Project = {
        id: `PROJ-${Date.now()}`,
        name,
        description,
        sections: [],
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_PROJECT', payload: newProject });
    }
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="projectName" className="block text-sm font-medium text-text-primary">Project Name *</label>
        <input
          id="projectName"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block w-full px-3 py-2 bg-surface border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
          required
        />
      </div>
      <div>
        <label htmlFor="projectDescription" className="block text-sm font-medium text-text-primary">Description</label>
        <textarea
          id="projectDescription"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="mt-1 block w-full px-3 py-2 bg-surface border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
        />
      </div>
      <div className="flex justify-end gap-4">
        <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
        <Button type="submit">{project ? 'Save Changes' : 'Create Project'}</Button>
      </div>
    </form>
  );
};

export default ProjectForm;