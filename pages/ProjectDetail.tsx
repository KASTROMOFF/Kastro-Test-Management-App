import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { Section, TestCase, Status, Priority } from '../types';
import { Plus, Edit, Trash2, Search, Upload, Download, Sparkles } from 'lucide-react';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ConfirmationModal from '../components/ConfirmationModal';
import TestCaseForm from '../components/TestCaseForm';
import SectionForm from '../components/SectionForm';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import { GoogleGenAI, Type } from "@google/genai";

const priorityOrder: Record<Priority, number> = {
    [Priority.Critical]: 4,
    [Priority.High]: 3,
    [Priority.Medium]: 2,
    [Priority.Low]: 1,
};

const ProjectDetail: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const { state, dispatch } = useData();
    const project = state.projects.find(p => p.id === projectId);

    // Section state
    const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
    const [isSectionFormOpen, setIsSectionFormOpen] = useState(false);
    const [editingSection, setEditingSection] = useState<Section | null>(null);
    const [deletingSection, setDeletingSection] = useState<Section | null>(null);

    // Test case state
    const [isTestCaseModalOpen, setIsTestCaseModalOpen] = useState(false);
    const [editingTestCase, setEditingTestCase] = useState<TestCase | null>(null);
    const [deletingTestCase, setDeletingTestCase] = useState<{ testCase: TestCase, sectionId: string } | null>(null);
    
    // AI state
    const [aiPrompt, setAiPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    // Filter and sort state
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<Status | 'all'>('all');
    const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
    const [sortBy, setSortBy] = useState('id-asc');

    useEffect(() => {
        if (project && project.sections.length > 0 && !selectedSectionId) {
            setSelectedSectionId(project.sections[0].id);
        }
        if (selectedSectionId && project && !project.sections.find(s => s.id === selectedSectionId)) {
            setSelectedSectionId(project.sections.length > 0 ? project.sections[0].id : null);
        }
    }, [project, selectedSectionId]);

    const selectedSection = useMemo(() => {
        if (!project || !selectedSectionId) return null;
        return project.sections.find(s => s.id === selectedSectionId);
    }, [project, selectedSectionId]);

    const filteredTestCases = useMemo(() => {
        if (!selectedSection) return [];
        const filtered = selectedSection.testCases
            .filter(tc => 
                tc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                tc.id.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .filter(tc => statusFilter === 'all' || tc.status === statusFilter)
            .filter(tc => priorityFilter === 'all' || tc.priority === priorityFilter);
        
        return filtered.sort((a, b) => {
            switch (sortBy) {
                case 'id-asc': return a.id.localeCompare(b.id);
                case 'id-desc': return b.id.localeCompare(a.id);
                case 'title-asc': return a.title.localeCompare(b.title);
                case 'title-desc': return b.title.localeCompare(a.title);
                case 'priority': return priorityOrder[b.priority] - priorityOrder[a.priority];
                default: return 0;
            }
        });
    }, [selectedSection, searchQuery, statusFilter, priorityFilter, sortBy]);

    if (!project) return <Navigate to="/projects" />;
    
    // Handlers
    const handleAddSection = () => { setEditingSection(null); setIsSectionFormOpen(true); };
    const handleEditSection = (section: Section) => { setEditingSection(section); setIsSectionFormOpen(true); };
    const handleAddTestCase = () => { setEditingTestCase(null); setIsTestCaseModalOpen(true); };
    const handleEditTestCase = (testCase: TestCase) => { setEditingTestCase(testCase); setIsTestCaseModalOpen(true); };

    const confirmDeleteSection = () => {
        if (deletingSection && projectId) {
            dispatch({ type: 'DELETE_SECTION', payload: { projectId, sectionId: deletingSection.id } });
            setDeletingSection(null);
        }
    };
    
    const confirmDeleteTestCase = () => {
        if (deletingTestCase && projectId) {
            dispatch({ type: 'DELETE_TEST_CASE', payload: { projectId, sectionId: deletingTestCase.sectionId, testCaseId: deletingTestCase.testCase.id } });
            setDeletingTestCase(null);
        }
    };

    const handleGenerateCases = async () => {
        if (!aiPrompt.trim() || !selectedSectionId || !projectId) return;
        setIsGenerating(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const responseSchema = {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        priority: { type: Type.STRING, enum: Object.values(Priority) },
                        steps: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    action: { type: Type.STRING },
                                    expectedResult: { type: Type.STRING },
                                },
                                required: ['action', 'expectedResult'],
                            }
                        },
                    },
                    required: ['title', 'priority', 'steps'],
                }
            };
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: aiPrompt,
                config: {
                    systemInstruction: `You are an expert QA engineer. Generate a list of test cases based on the user's request. Each test case must have a descriptive title, a priority (Critical, High, Medium, or Low), and detailed steps with actions and expected results. Your output must be a clean JSON array of test case objects adhering to the provided schema. Do not include any other text or explanations.`,
                    responseMimeType: "application/json",
                    responseSchema: responseSchema,
                },
            });
            const result = JSON.parse(response.text);
            const formattedTestCases = result.map((tc: any) => ({
                title: tc.title, description: `Generated from AI prompt: "${aiPrompt.substring(0, 50)}..."`, priority: tc.priority, preconditions: '', steps: tc.steps, expectedResults: '',
            }));
            dispatch({ type: 'ADD_BATCH_TEST_CASES', payload: { projectId, sectionId: selectedSectionId, testCases: formattedTestCases } });
            setAiPrompt('');
        } catch (error) {
            console.error("AI Generation Failed:", error);
            alert("Failed to generate test cases automatically.");
        } finally {
            setIsGenerating(false);
        }
    };
    
    return (
        <div>
            <div className="mb-6">
                <Link to="/projects" className="text-sm text-primary hover:underline">&larr; Back to Projects</Link>
                <h1 className="text-3xl font-bold text-text-primary">{project.name}</h1>
                <p className="text-text-secondary mt-1">{project.description}</p>
            </div>

            <Card className="mb-6">
                <div className="flex justify-between items-center mb-3">
                    <h2 className="text-xl font-semibold">Sections</h2>
                    <Button onClick={handleAddSection} size="sm"><Plus size={16}/> Add Section</Button>
                </div>
                {project.sections.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {project.sections.map(sec => (
                            <div key={sec.id} className="flex items-center rounded-lg border border-gray-300">
                                <button 
                                    onClick={() => setSelectedSectionId(sec.id)}
                                    className={`px-4 py-2 rounded-l-md transition-colors ${selectedSectionId === sec.id ? 'bg-primary text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
                                >
                                    {sec.name} ({sec.testCases.length})
                                </button>
                                <div className="flex items-center border-l border-gray-300 bg-gray-50 rounded-r-md">
                                   <button onClick={() => handleEditSection(sec)} className="p-2 text-gray-500 hover:text-indigo-500"><Edit size={16}/></button>
                                   <button onClick={() => setDeletingSection(sec)} className="p-2 text-gray-500 hover:text-red-500"><Trash2 size={16}/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-text-secondary py-4">No sections yet. Add one to get started.</p>
                )}
            </Card>

            {selectedSection ? (
                <div className="space-y-6" key={selectedSectionId}>
                    <Card>
                        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                           <Sparkles className="text-yellow-500" size={20}/> Generate Test Cases with AI
                        </h3>
                        <p className="text-sm text-text-secondary mb-3">Describe the tests you need, and AI will create them for the '{selectedSection.name}' section.</p>
                        <div className="flex gap-2">
                             <textarea 
                                value={aiPrompt}
                                onChange={e => setAiPrompt(e.target.value)}
                                placeholder={`e.g., "Create tests for successful user login, and failed login with wrong password"`}
                                rows={2}
                                className="input-field flex-grow"
                            />
                            <Button onClick={handleGenerateCases} disabled={isGenerating || !aiPrompt.trim()}>
                                {isGenerating ? 'Generating...' : 'Generate'}
                            </Button>
                        </div>
                    </Card>

                    <div className="bg-surface rounded-lg border border-gray-200 shadow-sm">
                        <div className="p-4 border-b border-gray-200 space-y-4">
                            <div className="flex justify-between items-center">
                                <h2 className="text-xl font-semibold">Test Cases ({selectedSection.name}): {filteredTestCases.length} / {selectedSection.testCases.length}</h2>
                                <div className="flex items-center gap-2">
                                    <Button onClick={() => {}} variant="secondary" size="sm" disabled><Upload size={14}/> Import</Button>
                                    <Button onClick={() => {}} variant="secondary" size="sm" disabled><Download size={14}/> Export</Button>
                                    <Button onClick={handleAddTestCase} size="sm"><Plus size={16} /> Add Test Case</Button>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-4">
                                <input type="text" placeholder="Search by title or ID..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="input-field w-full sm:w-64" />
                                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as Status | 'all')} className="filter-select">
                                    <option value="all">All Statuses</option>
                                    {Object.values(Status).map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                                <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value as Priority | 'all')} className="filter-select">
                                    <option value="all">All Priorities</option>
                                    {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
                                </select>
                                <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="filter-select">
                                    <option value="id-asc">Sort: ID (Asc)</option>
                                    <option value="id-desc">Sort: ID (Desc)</option>
                                    <option value="title-asc">Sort: Title (A-Z)</option>
                                    <option value="title-desc">Sort: Title (Z-A)</option>
                                    <option value="priority">Sort: Priority</option>
                                </select>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            {filteredTestCases.length === 0 ? (
                                <div className="text-center py-16 text-text-secondary">
                                    <p>No test cases match your criteria.</p>
                                </div>
                            ) : (
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="th-cell">ID</th><th className="th-cell">Title</th><th className="th-cell">Priority</th><th className="th-cell">Status</th><th className="th-cell">Assignee</th><th className="th-cell text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {filteredTestCases.map(tc => (
                                            <tr key={tc.id} className="hover:bg-gray-50">
                                                <td className="td-cell font-mono text-xs">{tc.id.split('-')[0]}...</td>
                                                <td className="td-cell font-medium text-text-primary">{tc.title}</td>
                                                <td className="td-cell"><Badge type="priority" value={tc.priority} /></td>
                                                <td className="td-cell"><Badge type="status" value={tc.status} /></td>
                                                <td className="td-cell text-text-secondary">{tc.assignee || 'Unassigned'}</td>
                                                <td className="td-cell text-right">
                                                    <button onClick={() => handleEditTestCase(tc)} className="text-indigo-600 hover:text-indigo-900 p-2"><Edit size={16}/></button>
                                                    <button onClick={() => setDeletingTestCase({testCase: tc, sectionId: selectedSection.id})} className="text-red-600 hover:text-red-900 p-2"><Trash2 size={16}/></button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            ) : project.sections.length > 0 && <p className="text-center text-text-secondary mt-8">Select a section to view its test cases.</p>}
            
            <style>{`
                .input-field { padding: 0.5rem 0.75rem; border-radius: 0.375rem; background-color: white; border: 1px solid #D1D5DB; } .input-field:focus { outline: none; box-shadow: 0 0 0 2px #3B82F6; border-color: #3B82F6; }
                .filter-select { padding: 0.5rem 2rem 0.5rem 0.75rem; border-radius: 0.375rem; background-color: white; border: 1px solid #D1D5DB; -moz-appearance: none; -webkit-appearance: none; appearance: none; background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e"); background-position: right 0.5rem center; background-repeat: no-repeat; background-size: 1.5em 1.5em;}
                .th-cell { padding: 0.75rem 1.5rem; text-align: left; font-size: 0.75rem; font-weight: 500; color: #6B7280; text-transform: uppercase; letter-spacing: 0.05em; }
                .td-cell { padding: 1rem 1.5rem; white-space: nowrap; font-size: 0.875rem; }
            `}</style>
            
            <Modal isOpen={isSectionFormOpen} onClose={() => setIsSectionFormOpen(false)} title={editingSection ? "Edit Section" : "Add Section"}>
                <SectionForm projectId={projectId as string} section={editingSection} onDone={() => setIsSectionFormOpen(false)} />
            </Modal>
            
            <Modal isOpen={isTestCaseModalOpen} onClose={() => setIsTestCaseModalOpen(false)} title={editingTestCase ? "Edit Test Case" : "Create Test Case"}>
                <TestCaseForm 
                    projectId={projectId as string} 
                    sectionId={selectedSectionId} 
                    testCase={editingTestCase} 
                    onDone={() => setIsTestCaseModalOpen(false)} 
                    sections={project.sections}
                    users={state.users}
                />
            </Modal>

            <ConfirmationModal
                isOpen={!!deletingSection}
                onClose={() => setDeletingSection(null)}
                onConfirm={confirmDeleteSection}
                title="Delete Section"
                message={`Are you sure you want to delete section "${deletingSection?.name}"? All its test cases will also be deleted.`}
            />

            <ConfirmationModal
                isOpen={!!deletingTestCase}
                onClose={() => setDeletingTestCase(null)}
                onConfirm={confirmDeleteTestCase}
                title="Delete Test Case"
                message={`Are you sure you want to delete the test case "${deletingTestCase?.testCase.title}"?`}
            />
        </div>
    );
};

export default ProjectDetail;