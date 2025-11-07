import React, { useState, useEffect, useMemo } from 'react';
import { TestPlan, Project, TestCase, Section, TestPlanStatus } from '../types';
import { useData } from '../context/DataContext';
import Button from './ui/Button';
import { ChevronRight } from 'lucide-react';

interface TestPlanFormProps {
  testPlan: TestPlan | null;
  onDone: () => void;
  projects: Project[];
  template?: { name: string, description: string } | null;
}

const TestPlanForm: React.FC<TestPlanFormProps> = ({ testPlan, onDone, projects, template }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [projectId, setProjectId] = useState<string>('');
    const [selectedTestCaseIds, setSelectedTestCaseIds] = useState<Set<string>>(new Set());
    const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

    const { dispatch } = useData();

    useEffect(() => {
        if (testPlan) {
            setName(testPlan.name);
            setDescription(testPlan.description);
            setProjectId(testPlan.projectId);
            setSelectedTestCaseIds(new Set(testPlan.testCaseIds));
        } else if (template) {
            setName(template.name);
            setDescription(template.description);
            setProjectId(projects.length > 0 ? projects[0].id : '');
            setSelectedTestCaseIds(new Set());
        } else {
            setName('');
            setDescription('');
            setProjectId(projects.length > 0 ? projects[0].id : '');
            setSelectedTestCaseIds(new Set());
        }
    }, [testPlan, template, projects]);

    const projectSections = useMemo(() => {
        const project = projects.find(p => p.id === projectId);
        return project ? project.sections : [];
    }, [projectId, projects]);

    const toggleSection = (sectionId: string) => {
        const newSet = new Set(expandedSections);
        if (newSet.has(sectionId)) newSet.delete(sectionId);
        else newSet.add(sectionId);
        setExpandedSections(newSet);
    }
    
    const handleTestCaseSelection = (caseId: string) => {
        const newSelection = new Set(selectedTestCaseIds);
        if (newSelection.has(caseId)) newSelection.delete(caseId);
        else newSelection.add(caseId);
        setSelectedTestCaseIds(newSelection);
    }

    const handleSectionSelection = (section: Section, checked: boolean) => {
        const newSelection = new Set(selectedTestCaseIds);
        section.testCases.forEach(tc => {
            if (checked) newSelection.add(tc.id);
            else newSelection.delete(tc.id);
        });
        setSelectedTestCaseIds(newSelection);
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !projectId) {
            alert('Please provide a name and select a project.');
            return;
        }

        const planData = {
            name,
            description,
            projectId,
            testCaseIds: Array.from(selectedTestCaseIds),
        };

        if (testPlan) {
            dispatch({ type: 'UPDATE_TESTPLAN', payload: { ...testPlan, ...planData } });
        } else {
            const newTestPlan: TestPlan = {
                id: `TP-${Date.now()}`,
                ...planData,
                status: TestPlanStatus.Draft,
                owner: null,
                createdAt: new Date().toISOString()
            };
            dispatch({ type: 'ADD_TESTPLAN', payload: newTestPlan });
        }
        onDone();
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
            <div>
                <label className="label">Plan Name *</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="input-field" />
            </div>
             <div>
                <label className="label">Project *</label>
                <select value={projectId} onChange={e => setProjectId(e.target.value)} required className="input-field">
                    <option value="" disabled>Select a project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
            </div>
            <div>
                <label className="label">Description / Scope</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="input-field" />
            </div>
            
            <div>
                <label className="label">Test Cases Selection ({selectedTestCaseIds.size} selected)</label>
                <div className="border dark:border-gray-600 rounded-md p-2 h-64 overflow-y-auto space-y-1">
                    {projectSections.length > 0 ? projectSections.map(section => {
                        const isExpanded = expandedSections.has(section.id);
                        const allSelected = section.testCases.every(tc => selectedTestCaseIds.has(tc.id));
                        const someSelected = !allSelected && section.testCases.some(tc => selectedTestCaseIds.has(tc.id));

                        return (
                        <div key={section.id}>
                             <div className="flex items-center p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                                <input type="checkbox"
                                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                    checked={allSelected}
                                    ref={input => { if(input) input.indeterminate = someSelected; }}
                                    onChange={e => handleSectionSelection(section, e.target.checked)}
                                    />
                                <button type="button" onClick={() => toggleSection(section.id)} className="flex-1 flex items-center text-left ml-3">
                                    <ChevronRight size={16} className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                                    <span className="ml-1 font-medium">{section.name} ({section.testCases.length})</span>
                                </button>
                             </div>
                             {isExpanded && (
                                 <div className="ml-8 mt-1 space-y-1">
                                     {section.testCases.map(tc => (
                                         <label key={tc.id} className="flex items-center space-x-3 p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedTestCaseIds.has(tc.id)}
                                                onChange={() => handleTestCaseSelection(tc.id)}
                                                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                            />
                                            <span className="text-sm text-gray-800 dark:text-gray-200">{tc.title}</span>
                                        </label>
                                     ))}
                                 </div>
                             )}
                        </div>
                    )}) : (
                        <div className="flex items-center justify-center h-full text-sm text-gray-500">
                           {projectId ? 'No sections or test cases in this project.' : 'Please select a project.'}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex justify-end gap-4 pt-4 border-t dark:border-gray-700">
                <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
                <Button type="submit">{testPlan ? 'Save Changes' : 'Create Plan'}</Button>
            </div>
            <style>{`
                .label { display: block; text-sm font-medium text-gray-700 dark:text-gray-300 mb-1; }
                .input-field { display: block; width: 100%; padding: 0.5rem 0.75rem; background-color: white; border: 1px solid #D1D5DB; border-radius: 0.375rem; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); outline: none; } .dark .input-field { background-color: #374151; border-color: #4B5563; color: white; } .input-field:focus { ring: 1px; ring-color: #3B82F6; border-color: #3B82F6; }`}</style>
        </form>
    );
};

export default TestPlanForm;
