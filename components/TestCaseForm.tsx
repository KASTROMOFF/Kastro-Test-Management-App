import React, { useState, useEffect } from 'react';
import { TestCase, Priority, Status, Section, User } from '../types';
import { useData } from '../context/DataContext';
import Button from './ui/Button';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";

interface TestCaseFormProps {
  projectId: string;
  sectionId: string | null;
  testCase: TestCase | null;
  onDone: () => void;
  sections: Section[];
  users: User[];
}

const TestCaseForm: React.FC<TestCaseFormProps> = ({ projectId, sectionId, testCase, onDone, sections, users }) => {
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>(Priority.Medium);
  const [status, setStatus] = useState<Status>(Status.NotRun);
  const [steps, setSteps] = useState<{ action: string, expectedResult: string }[]>([{ action: '', expectedResult: '' }]);
  const [assignee, setAssignee] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(sectionId);
  const [isAiLoading, setIsAiLoading] = useState<'' | 'title' | 'steps'>('');
  
  const { dispatch } = useData();

  useEffect(() => {
    if (testCase) {
      setTitle(testCase.title);
      setDescription(testCase.description);
      setPriority(testCase.priority);
      setStatus(testCase.status);
      setSteps(testCase.steps.length > 0 ? testCase.steps.map(s => ({ action: s.action, expectedResult: s.expectedResult })) : [{ action: '', expectedResult: '' }]);
      setAssignee(testCase.assignee);
      setSelectedSectionId(sectionId);
    } else {
        setTitle('');
        setDescription('');
        setPriority(Priority.Medium);
        setStatus(Status.NotRun);
        setSteps([{ action: '', expectedResult: '' }]);
        setAssignee(null);
        setSelectedSectionId(sectionId);
    }
  }, [testCase, sectionId]);
  
  const callAI = async (prompt: string, loadingKey: 'title' | 'steps') => {
      setIsAiLoading(loadingKey);
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
          const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-lite",
            contents: prompt
          });
          return response.text;
      } catch (error) {
          console.error(`AI call for ${loadingKey} failed:`, error);
          alert(`Failed to get AI suggestion for ${loadingKey}.`);
          return null;
      } finally {
          setIsAiLoading('');
      }
  };
  
  const handleSuggestTitle = async () => {
    const prompt = `Based on the following test case description and steps, suggest a concise and descriptive title.
    Description: "${description}"
    Steps: ${steps.map((s, i) => `\n${i+1}. Action: ${s.action}, Expected: ${s.expectedResult}`).join('')}
    Return only the title text.`;
    const suggestedTitle = await callAI(prompt, 'title');
    if (suggestedTitle) setTitle(suggestedTitle.replace(/["']/g, '')); // Remove quotes
  };
  
  const handleImproveSteps = async () => {
      const prompt = `Analyze the following test steps and improve them for clarity, conciseness, and adherence to QA best practices. Return a clean JSON array of objects, where each object has an "action" and "expectedResult" property.
      Steps: ${JSON.stringify(steps)}`;
      const improvedStepsJson = await callAI(prompt, 'steps');
      if (improvedStepsJson) {
          try {
              const parsedSteps = JSON.parse(improvedStepsJson);
              if(Array.isArray(parsedSteps) && parsedSteps.every(s => 'action' in s && 'expectedResult' in s)) {
                  setSteps(parsedSteps);
              }
          } catch(e) {
              alert("AI returned an invalid format for steps.");
          }
      }
  };

  const handleStepChange = (index: number, field: 'action' | 'expectedResult', value: string) => {
    const newSteps = [...steps];
    newSteps[index][field] = value;
    setSteps(newSteps);
  };
  
  const addStep = () => {
    setSteps([...steps, { action: '', expectedResult: '' }]);
  };

  const removeStep = (index: number) => {
    if (steps.length > 1) {
        setSteps(steps.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId || !selectedSectionId) {
        alert("Please ensure Title and Section are filled.");
        return;
    }

    const testCaseData = {
      title, description, priority, status, preconditions: '',
      steps: steps.map((s, i) => ({...s, step: i + 1})),
      expectedResults: '', assignee, updatedAt: new Date().toISOString(),
    };

    if (testCase) {
      dispatch({ type: 'UPDATE_TEST_CASE', payload: { projectId, sectionId: sectionId!, testCase: { ...testCase, ...testCaseData }, newSectionId: selectedSectionId }});
    } else {
      const newTestCase: TestCase = { id: `TC-${Date.now()}`, ...testCaseData, createdAt: new Date().toISOString() };
      dispatch({ type: 'ADD_TEST_CASE', payload: { projectId, sectionId: selectedSectionId, testCase: newTestCase } });
    }
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
      <div className="relative">
        <label className="block text-sm font-medium text-text-primary">Title *</label>
        <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="mt-1 input-field" />
        <Button type="button" size="sm" variant="secondary" onClick={handleSuggestTitle} disabled={isAiLoading === 'title'} className="absolute right-1 top-7">
            <Sparkles size={14} /> {isAiLoading === 'title' ? '...' : 'Suggest'}
        </Button>
      </div>
       <div>
            <label className="block text-sm font-medium text-text-primary">Section (Module) *</label>
            <select value={selectedSectionId || ''} onChange={e => setSelectedSectionId(e.target.value)} required className="mt-1 input-field" disabled={!testCase}>
                <option value="" disabled>Select a section</option>
                {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {!testCase && <p className="text-xs text-text-secondary mt-1">Section is determined by where you add the test case from.</p>}
        </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-text-primary">Status</label>
          <select value={status} onChange={e => setStatus(e.target.value as Status)} className="mt-1 input-field">
            {Object.values(Status).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-primary">Priority</label>
          <select value={priority} onChange={e => setPriority(e.target.value as Priority)} className="mt-1 input-field">
            {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
       <div>
          <label className="block text-sm font-medium text-text-primary">Assignee</label>
          <select value={assignee || 'unassigned'} onChange={e => setAssignee(e.target.value === 'unassigned' ? null : e.target.value)} className="mt-1 input-field">
            <option value="unassigned">Unassigned</option>
            {users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
          </select>
        </div>
      <div>
        <label className="block text-sm font-medium text-text-primary">Description</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="mt-1 input-field" />
      </div>

      <div>
        <div className="flex justify-between items-center mb-2">
            <h4 className="text-md font-semibold text-text-primary">Test Steps</h4>
            <Button type="button" size="sm" variant="secondary" onClick={handleImproveSteps} disabled={isAiLoading === 'steps'}>
                <Sparkles size={14} /> {isAiLoading === 'steps' ? 'Improving...' : 'Improve Steps'}
            </Button>
        </div>
        <div className="space-y-3">
          {steps.map((step, index) => (
            <div key={index} className="flex gap-2 items-start p-3 bg-gray-50 rounded-md border border-gray-200">
                <span className="font-bold text-gray-500 mt-2">{index + 1}.</span>
                <div className="flex-1 space-y-2">
                    <textarea placeholder="Action" value={step.action} onChange={e => handleStepChange(index, 'action', e.target.value)} rows={2} className="input-field w-full text-sm" />
                    <textarea placeholder="Expected Result" value={step.expectedResult} onChange={e => handleStepChange(index, 'expectedResult', e.target.value)} rows={2} className="input-field w-full text-sm" />
                </div>
                <button type="button" onClick={() => removeStep(index)} disabled={steps.length <= 1} className="text-red-500 hover:text-red-700 p-2 mt-1 disabled:opacity-50 disabled:cursor-not-allowed">
                    <Trash2 size={16} />
                </button>
            </div>
          ))}
        </div>
        <Button type="button" size="sm" variant="secondary" onClick={addStep} className="mt-2">
            <Plus size={16} /> Add Step
        </Button>
      </div>

      <style>{`.input-field { display: block; width: 100%; padding: 0.5rem 0.75rem; background-color: white; border: 1px solid #D1D5DB; border-radius: 0.375rem; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); outline: none; } .input-field:focus { box-shadow: 0 0 0 2px #3B82F6; border-color: #3B82F6; }`}</style>
      
      <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
        <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
        <Button type="submit">{testCase ? 'Save Changes' : 'Create Test Case'}</Button>
      </div>
    </form>
  );
};

export default TestCaseForm;