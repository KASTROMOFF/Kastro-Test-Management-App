import React, { useState } from 'react';
import { Defect, DefectStatus, Priority, UserRole } from '../types';
import { useData } from '../context/DataContext';
import Button from './ui/Button';
import { GoogleGenAI, Type } from "@google/genai";
import { Sparkles, X } from 'lucide-react';

interface DefectFormProps {
    defect: Defect | null;
    onDone: () => void;
    allDefects: Defect[];
}

interface AISuggestions {
    suggestedPriority: Priority;
    suggestedSeverity: Priority;
    suggestedAssignee: string | null;
    duplicateAnalysis: string;
}

const DefectForm: React.FC<DefectFormProps> = ({ defect, onDone, allDefects }) => {
    const { state, dispatch } = useData();
    const [title, setTitle] = useState(defect?.title || '');
    const [description, setDescription] = useState(defect?.description || '');
    const [status, setStatus] = useState(defect?.status || DefectStatus.Open);
    const [priority, setPriority] = useState(defect?.priority || Priority.Medium);
    const [severity, setSeverity] = useState(defect?.severity || Priority.Medium);
    const [assignee, setAssignee] = useState(defect?.assignee || null);

    // AI-related state
    const [observedBehavior, setObservedBehavior] = useState('');
    const [expectedBehavior, setExpectedBehavior] = useState('');
    const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [aiSuggestions, setAiSuggestions] = useState<AISuggestions | null>(null);


    const isEditable = !defect || state.currentUser?.role === UserRole.Admin || state.currentUser?.role === UserRole.TestManager || defect.assignee === state.currentUser?.name;
    
    const handleAiAnalysis = async () => {
        if (!title.trim() || !description.trim()) {
            alert("Please provide a Title and Description before analyzing.");
            return;
        }
        setIsAnalyzing(true);
        setAiSuggestions(null);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const historicalDefects = allDefects
                .filter(d => d.id !== defect?.id)
                .map(d => ({ id: d.id, title: d.title, priority: d.priority, severity: d.severity, assignee: d.assignee }))
                .slice(0, 20); // Limit context size

            const availableAssignees = state.users.map(u => u.name);

            const responseSchema = {
                type: Type.OBJECT,
                properties: {
                    suggestedPriority: { type: Type.STRING, enum: Object.values(Priority) },
                    suggestedSeverity: { type: Type.STRING, enum: Object.values(Priority) },
                    suggestedAssignee: { type: Type.STRING, enum: availableAssignees },
                    duplicateAnalysis: { type: Type.STRING }
                },
                required: ['suggestedPriority', 'suggestedSeverity', 'duplicateAnalysis']
            };

            const prompt = `
                As an expert QA analyst, analyze the following defect report.
                Current Defect:
                - Title: "${title}"
                - Description: "${description}"

                Context:
                - Available Assignees: ${JSON.stringify(availableAssignees)}
                - Historical Defects: ${JSON.stringify(historicalDefects)}

                Your Tasks:
                1.  Based on the description's keywords (e.g., 'crash', 'UI issue', 'data loss'), suggest a 'Priority' and 'Severity'.
                2.  Based on keywords and historical data, suggest the most likely 'Assignee'.
                3.  Analyze the 'Historical Defects' to find potential duplicates of the 'Current Defect'. Provide a brief 'duplicateAnalysis' string, mentioning the IDs of likely duplicates (e.g., "Possible duplicate of BUG-123, BUG-456."). If no duplicates are found, state that.
                
                Return a single JSON object matching the provided schema.
            `;

            const response = await ai.models.generateContent({
                model: "gemini-2.5-pro",
                contents: prompt,
                config: {
                    thinkingConfig: { thinkingBudget: 32768 },
                    responseMimeType: "application/json",
                    responseSchema: responseSchema,
                }
            });

            const result = JSON.parse(response.text);
            setAiSuggestions(result);

        } catch (error) {
            console.error("AI analysis failed:", error);
            alert("Failed to get AI suggestions.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !isEditable) return;

        const defectData = { title, description, status, priority, severity, assignee };

        if (defect) {
            dispatch({ type: 'UPDATE_DEFECT', payload: { ...defect, ...defectData } });
        } else {
            const newDefect: Defect = {
                id: `BUG-${Date.now()}`,
                ...defectData,
                createdAt: new Date().toISOString()
            };
            dispatch({ type: 'ADD_DEFECT', payload: newDefect });
        }
        onDone();
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
            <div>
                <label className="label">Title *</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="input-field" disabled={!isEditable} />
            </div>
            
            <div>
                <label className="label">Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={5} className="input-field" disabled={!isEditable} />
            </div>

            {isEditable && (
                 <div className="p-4 border rounded-md bg-blue-50 border-blue-200 space-y-3">
                     <h4 className="text-sm font-semibold text-blue-800 flex items-center gap-2"><Sparkles size={16}/> AI Assistant</h4>
                      <Button type="button" variant="secondary" size="sm" onClick={handleAiAnalysis} disabled={isAnalyzing || !title || !description}>
                         {isAnalyzing ? 'Analyzing...' : 'Get AI Suggestions'}
                     </Button>
                     {isAnalyzing && <p className="text-xs text-blue-700">Gemini Pro is thinking...</p>}
                     {aiSuggestions && (
                         <div className="p-3 bg-white rounded border border-blue-300 space-y-3 relative animate-fade-in">
                            <button type="button" onClick={() => setAiSuggestions(null)} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"><X size={16}/></button>
                            <h5 className="text-xs font-bold text-gray-700">Suggestions:</h5>
                            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold">Priority:</span> {aiSuggestions.suggestedPriority}
                                    <button type="button" onClick={() => setPriority(aiSuggestions.suggestedPriority)} className="text-xs text-primary hover:underline">(Apply)</button>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold">Severity:</span> {aiSuggestions.suggestedSeverity}
                                     <button type="button" onClick={() => setSeverity(aiSuggestions.suggestedSeverity)} className="text-xs text-primary hover:underline">(Apply)</button>
                                </div>
                                {aiSuggestions.suggestedAssignee && (
                                     <div className="flex items-center gap-2">
                                        <span className="font-semibold">Assignee:</span> {aiSuggestions.suggestedAssignee}
                                         <button type="button" onClick={() => setAssignee(aiSuggestions.suggestedAssignee)} className="text-xs text-primary hover:underline">(Apply)</button>
                                    </div>
                                )}
                            </div>
                            <div>
                                 <p className="text-xs font-semibold text-gray-700">Duplicate Analysis:</p>
                                 <p className="text-xs text-gray-600 mt-1">{aiSuggestions.duplicateAnalysis}</p>
                            </div>
                         </div>
                     )}
                 </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value as DefectStatus)} className="input-field" disabled={!isEditable}>
                    {Object.values(DefectStatus).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select value={priority} onChange={e => setPriority(e.target.value as Priority)} className="input-field" disabled={!isEditable}>
                    {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="label">Severity</label>
                    <select value={severity} onChange={e => setSeverity(e.target.value as Priority)} className="input-field" disabled={!isEditable}>
                        {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </div>
                <div>
                  <label className="label">Assignee</label>
                  <select value={assignee || 'unassigned'} onChange={e => setAssignee(e.target.value === 'unassigned' ? null : e.target.value)} className="input-field" disabled={!isEditable}>
                    <option value="unassigned">Unassigned</option>
                    {state.users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                  </select>
                </div>
            </div>
            
            <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
                <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
                {isEditable && <Button type="submit">{defect ? 'Save Changes' : 'Create Defect'}</Button>}
            </div>
             <style>{`
                .label { display: block; text-sm font-medium text-text-primary mb-1; }
                .input-field { display: block; width: 100%; padding: 0.5rem 0.75rem; background-color: white; border: 1px solid #D1D5DB; border-radius: 0.375rem; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); outline: none; } 
                .input-field:focus { box-shadow: 0 0 0 2px #3B82F6; border-color: #3B82F6; }
                @keyframes fade-in { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
                .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
            `}</style>
        </form>
    )
}

export default DefectForm;