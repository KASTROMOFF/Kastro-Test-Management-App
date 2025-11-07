import React, { useState } from 'react';
import { Requirement, RequirementStatus, Priority, Project } from '../types';
import { useData } from '../context/DataContext';
import Button from './ui/Button';
import { GoogleGenAI, Type } from "@google/genai";
import { Sparkles } from 'lucide-react';

interface RequirementFormProps {
    requirement: Requirement | null;
    onDone: () => void;
    projects: Project[];
}

const RequirementForm: React.FC<RequirementFormProps> = ({ requirement, onDone, projects }) => {
    const [title, setTitle] = useState(requirement?.title || '');
    const [description, setDescription] = useState(requirement?.description || '');
    const [status, setStatus] = useState(requirement?.status || RequirementStatus.Active);
    const [priority, setPriority] = useState(requirement?.priority || Priority.Medium);
    const [autoGenerate, setAutoGenerate] = useState(true);
    const [selectedProjectId, setSelectedProjectId] = useState(projects.length > 0 ? projects[0].id : '');
    const [isLoading, setIsLoading] = useState(false);
    
    const { dispatch } = useData();

    const generateTestCasesWithAI = async () => {
        setIsLoading(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            
            const responseSchema = {
                type: Type.OBJECT,
                properties: {
                    sectionName: { type: Type.STRING },
                    testCases: {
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
                    }
                },
                required: ['sectionName', 'testCases'],
            };

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: `Requirement Title: ${title}. Requirement Description: ${description}`,
                config: {
                    systemInstruction: `You are a world-class QA engineer. Your task is to analyze a given software requirement and generate a comprehensive set of test cases. Based on the requirement's title and description, first determine the most appropriate functional module (e.g., 'Authentication', 'User Profile', 'Payment Processing', 'Search Functionality'). Then, create a list of test cases for that requirement. Each test case must have a descriptive title, a priority (Critical, High, Medium, or Low), and detailed steps with actions and expected results. Your output must be a clean JSON object adhering to the provided schema.`,
                    responseMimeType: "application/json",
                    responseSchema: responseSchema,
                },
            });
            
            const result = JSON.parse(response.text);
            const formattedTestCases = result.testCases.map((tc: any) => ({
                title: tc.title,
                description: `Generated from requirement: ${title}`,
                priority: tc.priority,
                preconditions: '',
                steps: tc.steps.map((s: any, i: number) => ({ ...s, step: i + 1})),
                expectedResults: '',
            }));

            dispatch({
                type: 'ADD_TEST_SUITE',
                payload: {
                    projectId: selectedProjectId,
                    sectionName: result.sectionName,
                    testCases: formattedTestCases,
                }
            });

        } catch (error) {
            console.error("AI Generation Failed:", error);
            alert("Failed to generate test cases automatically. Please create them manually.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        const requirementData = { title, description, status, priority };

        if (requirement) {
            dispatch({ type: 'UPDATE_REQUIREMENT', payload: { ...requirement, ...requirementData } });
        } else {
            const newRequirement: Requirement = {
                id: `REQ-${Date.now()}`,
                ...requirementData,
                createdAt: new Date().toISOString()
            };
            dispatch({ type: 'ADD_REQUIREMENT', payload: newRequirement });
        }
        
        if (autoGenerate && selectedProjectId && !requirement) {
            await generateTestCasesWithAI();
        }

        onDone();
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium">Title *</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="mt-1 input-field" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                  <label className="block text-sm font-medium">Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value as RequirementStatus)} className="mt-1 input-field">
                    {Object.values(RequirementStatus).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium">Priority</label>
                  <select value={priority} onChange={e => setPriority(e.target.value as Priority)} className="mt-1 input-field">
                    {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium">Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="mt-1 input-field" />
            </div>

            {!requirement && (
                 <div>
                    <label className="block text-sm font-medium text-text-primary">Target Project</label>
                    <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)} required className="mt-1 input-field" disabled={projects.length === 0}>
                        {projects.length > 0 ? (
                             projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)
                        ) : (
                            <option>Please create a project first</option>
                        )}
                    </select>
                    <div className="mt-3 flex items-center">
                        <input id="auto-generate" type="checkbox" checked={autoGenerate} onChange={e => setAutoGenerate(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" disabled={projects.length === 0} />
                        <label htmlFor="auto-generate" className="ml-2 block text-sm text-text-primary">
                            Automatically generate test cases (AI) <Sparkles className="inline-block w-4 h-4 text-yellow-500" />
                        </label>
                    </div>
                </div>
            )}

            <div className="flex justify-end gap-4">
                <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
                <Button type="submit" disabled={isLoading}>{isLoading ? 'Generating...' : (requirement ? 'Save Changes' : 'Create Requirement')}</Button>
            </div>
            <style>{`.input-field { display: block; width: 100%; padding: 0.5rem 0.75rem; background-color: white; border: 1px solid #D1D5DB; border-radius: 0.375rem; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); outline: none; } .input-field:focus { box-shadow: 0 0 0 2px #3B82F6; border-color: #3B82F6; }`}</style>
        </form>
    )
}

export default RequirementForm;