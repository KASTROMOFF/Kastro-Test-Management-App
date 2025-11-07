import React, { useState, useMemo } from 'react';
import { BarChart3, FileText, CheckCircle, XCircle, AlertTriangle, HelpCircle, ChevronRight } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Status, Priority, Project, TestCase } from '../types';
import Card from '../components/ui/Card';

const Reports: React.FC = () => {
    const { state } = useData();
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(state.projects[0]?.id || null);

    const reportData = useMemo(() => {
        if (!selectedProjectId) return null;
        const project = state.projects.find(p => p.id === selectedProjectId);
        if (!project) return null;

        const allTestCases = project.sections.flatMap(s => s.testCases);
        const total = allTestCases.length;

        const statusCounts = {
            [Status.Pass]: allTestCases.filter(tc => tc.status === Status.Pass).length,
            [Status.Fail]: allTestCases.filter(tc => tc.status === Status.Fail).length,
            [Status.Blocked]: allTestCases.filter(tc => tc.status === Status.Blocked).length,
            [Status.NotRun]: allTestCases.filter(tc => tc.status === Status.NotRun).length,
            [Status.InProgress]: allTestCases.filter(tc => tc.status === Status.InProgress).length,
        };
        
        const priorityCounts = {
            [Priority.Critical]: allTestCases.filter(tc => tc.priority === Priority.Critical).length,
            [Priority.High]: allTestCases.filter(tc => tc.priority === Priority.High).length,
            [Priority.Medium]: allTestCases.filter(tc => tc.priority === Priority.Medium).length,
            [Priority.Low]: allTestCases.filter(tc => tc.priority === Priority.Low).length,
        };
        
        const recentRuns = state.testRuns
            .filter(tr => tr.projectId === selectedProjectId)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 5);

        return { project, total, statusCounts, priorityCounts, recentRuns };
    }, [selectedProjectId, state.projects, state.testRuns]);

    const BarChart: React.FC<{ data: Record<string, number>, colors: Record<string, string> }> = ({ data, colors }) => {
        const total = Object.values(data).reduce((sum, value) => sum + value, 0);
        if (total === 0) return <p className="text-center text-gray-500 py-4">No data to display.</p>;
        
        return (
            <div className="space-y-3">
                {Object.entries(data).map(([key, value]) => (
                    <div key={key} className="flex items-center">
                        <span className="w-28 text-sm text-gray-600 dark:text-gray-400">{key}</span>
                        <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-5">
                           <div
                                className={`h-5 rounded-full ${colors[key] || 'bg-gray-500'} flex items-center justify-end pr-2 text-white text-xs font-bold`}
                                style={{ width: `${(value / total) * 100}%` }}
                            >
                               {value}
                           </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    const statusColors: Record<Status, string> = {
        [Status.Pass]: 'bg-success', [Status.Fail]: 'bg-error', [Status.Blocked]: 'bg-warning',
        [Status.InProgress]: 'bg-primary', [Status.NotRun]: 'bg-gray-400'
    };
    
    const priorityColors: Record<Priority, string> = {
        [Priority.Critical]: 'bg-red-600', [Priority.High]: 'bg-orange-500', [Priority.Medium]: 'bg-yellow-500', [Priority.Low]: 'bg-green-500'
    };
    
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                 <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Reports & Analytics</h1>
                 {state.projects.length > 0 && (
                    <select
                        value={selectedProjectId || ''}
                        onChange={e => setSelectedProjectId(e.target.value)}
                        className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary"
                    >
                        {state.projects.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                 )}
            </div>

            {!selectedProjectId || !reportData ? (
                 <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-lg shadow">
                    <BarChart3 size={64} className="mx-auto text-gray-400" />
                    <h2 className="mt-4 text-xl font-semibold text-gray-700 dark:text-gray-200">No Project Selected</h2>
                    <p className="mt-2 text-gray-500 dark:text-gray-400">{state.projects.length > 0 ? 'Select a project to view its reports.' : 'Create a project to start generating reports.'}</p>
                </div>
            ) : (
                <div className="space-y-6">
                    <Card>
                        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mb-1">{reportData.project.name}</h2>
                        <p className="text-gray-600 dark:text-gray-400">Showing overall statistics for all test cases.</p>
                    </Card>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card title="Test Case Status">
                            <BarChart data={reportData.statusCounts} colors={statusColors} />
                        </Card>
                        <Card title="Test Case Priority">
                            <BarChart data={reportData.priorityCounts} colors={priorityColors} />
                        </Card>
                    </div>
                     <Card title="Recent Test Runs">
                        {reportData.recentRuns.length > 0 ? (
                            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                                {reportData.recentRuns.map(run => (
                                    <li key={run.id} className="py-3 flex justify-between items-center">
                                        <div>
                                            <p className="font-semibold text-primary">{run.name}</p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">{run.status} - {new Date(run.createdAt).toLocaleDateString()}</p>
                                        </div>
                                        <ChevronRight size={20} className="text-gray-400"/>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                             <p className="text-center text-gray-500 py-4">No test runs found for this project.</p>
                        )}
                    </Card>
                </div>
            )}
        </div>
    );
};

export default Reports;