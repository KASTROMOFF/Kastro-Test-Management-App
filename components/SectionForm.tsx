
import React, { useState, useEffect } from 'react';
import { Section } from '../types';
import { useData } from '../context/DataContext';
import Button from './ui/Button';

interface SectionFormProps {
  projectId: string;
  section: Section | null;
  onDone: () => void;
}

const SectionForm: React.FC<SectionFormProps> = ({ projectId, section, onDone }) => {
  const [name, setName] = useState('');
  const { dispatch } = useData();

  useEffect(() => {
    if (section) {
      setName(section.name);
    } else {
      setName('');
    }
  }, [section]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !projectId) return;

    if (section) {
      const updatedSection: Section = { ...section, name };
      dispatch({ type: 'UPDATE_SECTION', payload: { projectId, section: updatedSection } });
    } else {
      const newSection: Section = {
        id: `SEC-${Date.now()}`,
        name,
        testCases: [],
      };
      dispatch({ type: 'ADD_SECTION', payload: { projectId, section: newSection } });
    }
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="sectionName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Section Name *</label>
        <input
          id="sectionName"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
          required
          autoFocus
        />
      </div>
      <div className="flex justify-end gap-4">
        <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
        <Button type="submit">{section ? 'Save Changes' : 'Create Section'}</Button>
      </div>
    </form>
  );
};

export default SectionForm;
