import React, { useState, useEffect, useMemo } from 'react';
import { TestRun, Project, User, TestPlan, Section, Status, TestRunStatus, TestCase } from '../types';
import { useData } from '../context/DataContext';
import Button from './ui/Button';

interface TestRunFormProps {
  testRun: TestRun | null;
  onDone: () => void;
  projects: Project[];
  users: User[];
  planToRun?: TestPlan | null;
}

const TestRunForm: React.FC<TestRunFormProps> = ({ testRun, onDone, projects, users, planToRun }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [projectId, setProjectId] = useState('');
    const [assignee, setAssignee] = useState<string | null>(null);
    const [selectedTestCaseIds, setSelectedTestCaseIds] = useState<Set<string>>(new Set());
    const [selectedSectionIds, setSelectedSectionIds] = useState<Set<string>>(new Set());

    const { dispatch } = useData();

    useEffect(() => {
        if (testRun) {
            setName(testRun.name);
            setDescription(testRun.description);
            setProjectId(testRun.projectId);
            setAssignee(testRun.assignee);
            setSelectedTestCaseIds(new Set(testRun.testCases.map(tc => tc.id)));
            // Pre-select sections based on test cases
            const project = projects.find(p => p.id === testRun.projectId);
            if (project) {
                const sectionIds = new Set<string>();
                testRun.testCases.forEach(tc => {
                    const section = project.sections.find(s => s.testCases.some(c => c.id === tc.id));
                    if(section) sectionIds.add(section.id);
                });
                setSelectedSectionIds(sectionIds);
            }
        } else if (planToRun) {
            setName(`Run for: ${planToRun.name}`);
            setDescription(planToRun.description);
            setProjectId(planToRun.projectId);
            setAssignee(planToRun.owner);
            setSelectedTestCaseIds(new Set(planToRun.testCaseIds));
             const project = projects.find(p => p.id === planToRun.projectId);
            if (project) {
                const sectionIds = new Set<string>();
                planToRun.testCaseIds.forEach(tcId => {
                    const section = project.sections.find(s => s.testCases.some(c => c.id === tcId));
                    if(section) sectionIds.add(section.id);
                });
                setSelectedSectionIds(sectionIds);
            }
        } else {
            setName('');
            setDescription('');
            setProjectId(projects.length > 0 ? projects[0].id : '');
            setAssignee(null);
            setSelectedTestCaseIds(new Set());
            setSelectedSectionIds(new Set());
        }
    }, [testRun, planToRun, projects]);

    const projectSections = useMemo(() => {
        const project = projects.find(p => p.id === projectId);
        return project ? project.sections : [];
    }, [projectId, projects]);

    const availableTestCases = useMemo(() => {
        if (selectedSectionIds.size === 0) return [];
        return projectSections
            .filter(s => selectedSectionIds.has(s.id))
            .flatMap(s => s.testCases);
    }, [projectSections, selectedSectionIds]);

    const handleSectionSelection = (sectionId: string) => {
        const newSelection = new Set(selectedSectionIds);
        if (newSelection.has(sectionId)) newSelection.delete(sectionId);
        else newSelection.add(sectionId);
        setSelectedSectionIds(newSelection);
        
        // Unselect test cases from deselected sections
        const casesFromDeselected = projectSections
            .find(s => s.id === sectionId)?.testCases.map(tc => tc.id) || [];
        const newSelectedCases = new Set(selectedTestCaseIds);
        casesFromDeselected.forEach(id => newSelectedCases.delete(id));
        setSelectedTestCaseIds(newSelectedCases);
    }

    const handleTestCaseSelection = (caseId: string) => {
        const newSelection = new Set(selectedTestCaseIds);
        if (newSelection.has(caseId)) newSelection.delete(caseId);
        else newSelection.add(caseId);
        setSelectedTestCaseIds(newSelection);
    }
    
    const selectAllVisible = () => {
        const newSelection = new Set(selectedTestCaseIds);
        availableTestCases.forEach(tc => newSelection.add(tc.id));
        setSelectedTestCaseIds(newSelection);
    }

    const deselectAllVisible = () => {
        const newSelection = new Set(selectedTestCaseIds);
        availableTestCases.forEach(tc => newSelection.delete(tc.id));
        setSelectedTestCaseIds(newSelection);
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !projectId) {
            alert('Please provide a name and select a project.');
            return;
        }

        const testCasesForRun = Array.from(selectedTestCaseIds).map(id => ({ id, status: Status.NotRun }));

        if (testRun) {
             const updatedTestRun: TestRun = {
                ...testRun, name, description, projectId, assignee,
                testCases: testCasesForRun.map(tc => {
                    const existing = testRun.testCases.find(etc => etc.id === tc.id);
                    return existing ? existing : tc;
                }),
            };
            dispatch({ type: 'UPDATE_TESTRUN', payload: updatedTestRun });
        } else {
            const newTestRun: TestRun = {
                id: `TR-${Date.now()}`, name, description, projectId, assignee,
                testCases: testCasesForRun, status: TestRunStatus.NotStarted, createdAt: new Date().toISOString(),
            };
            dispatch({ type: 'ADD_TESTRUN', payload: newTestRun });
        }
        onDone();
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
            <div>
                <label className="label">Run Name *</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="input-field" />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="label">Project *</label>
                    <select value={projectId} onChange={e => setProjectId(e.target.value)} required className="input-field" disabled={!!planToRun || !!testRun}>
                        <option value="" disabled>Select a project</option>
                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </div>
                 <div>
                    <label className="label">Assignee</label>
                    <select value={assignee || 'unassigned'} onChange={e => setAssignee(e.target.value === 'unassigned' ? null : e.target.value)} className="input-field">
                        <option value="unassigned">Unassigned</option>
                        {users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                    </select>
                </div>
            </div>
            <div>
                <label className="label">Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="input-field" />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="label">Sections</label>
                    <div className="border dark:border-gray-600 rounded-md p-2 h-48 overflow-y-auto space-y-1">
                        {projectSections.length > 0 ? projectSections.map(section => (
                            <label key={section.id} className="flex items-center space-x-3 p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer">
                                <input type="checkbox"
                                    checked={selectedSectionIds.has(section.id)}
                                    onChange={() => handleSectionSelection(section.id)}
                                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                />
                                <span className="text-sm text-gray-800 dark:text-gray-200">{section.name} ({section.testCases.length})</span>
                            </label>
                        )) : <p className="text-center text-sm text-gray-500 pt-4">Select a project to see sections.</p>}
                    </div>
                </div>
                 <div>
                    <label className="label">Test Cases ({selectedTestCaseIds.size} selected)</label>
                    <div className="border dark:border-gray-600 rounded-md p-2 h-48 overflow-y-auto space-y-1">
                       {availableTestCases.length > 0 ? (
                           <>
                           <div className="flex gap-2 mb-2">
                                <button type="button" onClick={selectAllVisible} className="text-xs text-primary hover:underline">Select All</button>
                                <button type="button" onClick={deselectAllVisible} className="text-xs text-primary hover:underline">Deselect All</button>
                           </div>
                           {availableTestCases.map(tc => (
                            <label key={tc.id} className="flex items-center space-x-3 p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer">
                                <input type="checkbox"
                                    checked={selectedTestCaseIds.has(tc.id)}
                                    onChange={() => handleTestCaseSelection(tc.id)}
                                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                />
                                <span className="text-sm text-gray-800 dark:text-gray-200">{tc.title}</span>
                            </label>
                       ))}</>
                       ) : <p className="text-center text-sm text-gray-500 pt-4">Select one or more sections to see test cases.</p>}
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-4 pt-4 border-t dark:border-gray-700">
                <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
                <Button type="submit" disabled={selectedTestCaseIds.size === 0}>{testRun ? 'Save Changes' : 'Create Run'}</Button>
            </div>
            <style>{`
                .label { display: block; text-sm font-medium text-gray-700 dark:text-gray-300 mb-1; }
                .input-field { display: block; width: 100%; padding: 0.5rem 0.75rem; background-color: white; border: 1px solid #D1D5DB; border-radius: 0.375rem; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); outline: none; } .dark .input-field { background-color: #374151; border-color: #4B5563; color: white; } .input-field:focus { ring: 1px; ring-color: #3B82F6; border-color: #3B82F6; }`}</style>
        </form>
    );
};

export default TestRunForm;