import React, { useMemo, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { Status, TestCase, TestRunStatus, Priority } from '../types';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Briefcase, User, Sparkles } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const TestRunStatusBadge: React.FC<{ status: TestRunStatus }> = ({ status }) => {
    const colors: Record<TestRunStatus, string> = {
        [TestRunStatus.NotStarted]: 'bg-gray-100 text-gray-800',
        [TestRunStatus.InProgress]: 'bg-blue-100 text-blue-800',
        [TestRunStatus.Completed]: 'bg-green-100 text-green-800',
        [TestRunStatus.OnHold]: 'bg-yellow-100 text-yellow-800',
        [TestRunStatus.Cancelled]: 'bg-red-100 text-red-800',
    };
    return <span className={`px-2 py-1 text-sm font-medium rounded-full ${colors[status]}`}>{status}</span>
}

const ProgressBar: React.FC<{ stats: { total: number, passed: number, failed: number, blocked: number, notRun: number } }> = ({ stats }) => {
    if (stats.total === 0) return <div className="h-4 bg-gray-200 rounded-full"></div>;
    
    const passedWidth = (stats.passed / stats.total) * 100;
    const failedWidth = (stats.failed / stats.total) * 100;
    const blockedWidth = (stats.blocked / stats.total) * 100;

    return (
        <div className="flex h-4 bg-gray-200 rounded-full overflow-hidden">
            <div style={{ width: `${passedWidth}%` }} className="bg-success"></div>
            <div style={{ width: `${failedWidth}%` }} className="bg-error"></div>
            <div style={{ width: `${blockedWidth}%` }} className="bg-warning"></div>
        </div>
    );
}

const TestRunDetail: React.FC = () => {
    const { testRunId } = useParams<{ testRunId: string }>();
    const { state, dispatch } = useData();
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    
    const testRun = state.testRuns.find(tr => tr.id === testRunId);

    const { project, testCasesWithDetails, stats } = useMemo(() => {
        if (!testRun) return { project: null, testCasesWithDetails: [], stats: null };
        
        const project = state.projects.find(p => p.id === testRun.projectId);
        if (!project) return { project: null, testCasesWithDetails: [], stats: null };

        const allProjectTestCases = project.sections.flatMap(s => s.testCases);
        
        const testCasesWithDetails = testRun.testCases.map(runCase => {
            const details = allProjectTestCases.find(tc => tc.id === runCase.id);
            return {
                ...details,
                statusInRun: runCase.status,
            } as TestCase & { statusInRun: Status };
        }).filter(tc => tc.id);
        
        const total = testCasesWithDetails.length;
        const passed = testCasesWithDetails.filter(tc => tc.statusInRun === Status.Pass).length;
        const failed = testCasesWithDetails.filter(tc => tc.statusInRun === Status.Fail).length;
        const blocked = testCasesWithDetails.filter(tc => tc.statusInRun === Status.Blocked).length;
        const notRun = testCasesWithDetails.filter(tc => tc.statusInRun === Status.NotRun).length;
        const inProgress = testCasesWithDetails.filter(tc => tc.statusInRun === Status.InProgress).length;

        return { project, testCasesWithDetails, stats: { total, passed, failed, blocked, notRun, inProgress } };

    }, [testRun, state.projects]);


    if (!testRun || !project || !stats) {
        return <Navigate to="/test-runs" />;
    }
    
    const handleStatusChange = (testCaseId: string, newStatus: Status) => {
        dispatch({ type: 'UPDATE_TESTRUN_TESTCASE_STATUS', payload: { testRunId: testRun.id, testCaseId, status: newStatus }});
    }

    const analyzeFailures = async () => {
        setIsGenerating(true);
        setIsAiModalOpen(true);
        setAiAnalysis('');

        const failedCases = testCasesWithDetails.filter(tc => tc.statusInRun === 'Fail');
        const failedCasesData = failedCases.map(tc => ({
            title: tc.title,
            description: tc.description,
            steps: tc.steps.map(s => `Action: ${s.action}, Expected: ${s.expectedResult}`).join('; ')
        }));

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const prompt = `
                As a senior QA analyst, analyze the following set of failed test cases from a single test run.
                Identify potential patterns, suggest a likely root cause, and group the failures by feature or component.
                Provide a concise but thorough analysis in markdown format.

                Failed Test Cases:
                ${JSON.stringify(failedCasesData, null, 2)}
            `;
            const response = await ai.models.generateContent({
                model: "gemini-2.5-pro",
                contents: prompt,
                config: {
                    thinkingConfig: { thinkingBudget: 32768 }
                }
            });
            setAiAnalysis(response.text);
        } catch (error) {
            console.error("AI analysis failed:", error);
            setAiAnalysis("Sorry, I was unable to analyze the failures at this time.");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div>
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <Link to="/test-runs" className="text-sm text-primary hover:underline">&larr; Back to Test Runs</Link>
                    <h1 className="text-3xl font-bold text-text-primary mt-1">{testRun.name}</h1>
                    <p className="text-text-secondary mt-1">{testRun.description}</p>
                    <div className="flex items-center gap-6 text-sm text-text-secondary mt-3">
                        <span className="flex items-center gap-2"><Briefcase size={14} /> {project.name}</span>
                        <span className="flex items-center gap-2"><User size={14} /> {testRun.assignee || 'Unassigned'}</span>
                        <TestRunStatusBadge status={testRun.status} />
                    </div>
                </div>
                 {stats.failed > 0 && (
                    <Button onClick={analyzeFailures} disabled={isGenerating}>
                        <Sparkles size={16} />
                        {isGenerating ? 'Analyzing...' : 'Analyze Failures'}
                    </Button>
                )}
            </div>

            {/* Stats & Progress */}
            <div className="bg-surface rounded-lg border border-gray-200 shadow-sm p-6 mb-6">
                <h2 className="text-lg font-semibold mb-3">Execution Progress</h2>
                <ProgressBar stats={stats} />
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4 text-center">
                    <div className="p-2 rounded bg-green-50">
                        <p className="text-2xl font-bold text-green-600">{stats.passed}</p>
                        <p className="text-xs text-gray-500">Passed</p>
                    </div>
                     <div className="p-2 rounded bg-red-50">
                        <p className="text-2xl font-bold text-red-600">{stats.failed}</p>
                        <p className="text-xs text-gray-500">Failed</p>
                    </div>
                     <div className="p-2 rounded bg-yellow-50">
                        <p className="text-2xl font-bold text-yellow-600">{stats.blocked}</p>
                        <p className="text-xs text-gray-500">Blocked</p>
                    </div>
                     <div className="p-2 rounded bg-gray-100">
                        <p className="text-2xl font-bold text-gray-600">{stats.notRun}</p>
                        <p className="text-xs text-gray-500">Not Run</p>
                    </div>
                     <div className="p-2 rounded bg-blue-50">
                        <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
                        <p className="text-xs text-gray-500">Total</p>
                    </div>
                </div>
            </div>

            {/* Test Cases Table */}
             <div className="bg-surface rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                     <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="th-cell">ID</th>
                                <th className="th-cell">Title</th>
                                <th className="th-cell">Priority</th>
                                <th className="th-cell w-48">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {testCasesWithDetails.map(tc => (
                                <tr key={tc.id} className="hover:bg-gray-50">
                                    <td className="td-cell font-mono text-xs">{tc.id.split('-')[0]}...</td>
                                    <td className="td-cell font-medium text-text-primary">{tc.title}</td>
                                    <td className="td-cell"><Badge type="priority" value={tc.priority} /></td>
                                    <td className="td-cell">
                                        <select 
                                            value={tc.statusInRun} 
                                            onChange={e => handleStatusChange(tc.id, e.target.value as Status)}
                                            className="status-select"
                                        >
                                            {Object.values(Status).map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
             <Modal isOpen={isAiModalOpen} onClose={() => setIsAiModalOpen(false)} title="AI Failure Analysis">
                {isGenerating ? (
                    <div className="flex flex-col items-center justify-center h-48">
                        <Sparkles className="w-12 h-12 text-primary animate-pulse" />
                        <p className="mt-4 text-text-secondary">Analyzing with Gemini Pro...</p>
                    </div>
                ) : (
                    <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: aiAnalysis.replace(/\n/g, '<br />') }}></div>
                )}
            </Modal>
            <style>{`
                .th-cell { padding: 0.75rem 1.5rem; text-align: left; font-size: 0.75rem; font-weight: 500; color: #6B7280; text-transform: uppercase; letter-spacing: 0.05em; }
                .td-cell { padding: 1rem 1.5rem; white-space: nowrap; font-size: 0.875rem; }
                .status-select { width: 100%; padding: 0.25rem 0.5rem; border-radius: 0.375rem; background-color: white; border: 1px solid #D1D5DB; }
            `}</style>
        </div>
    );
};

export default TestRunDetail;