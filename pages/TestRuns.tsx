import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, Edit, Trash2, MoreVertical, Briefcase, User as UserIcon } from 'lucide-react';
import { useData } from '../context/DataContext';
import { TestRun, Status, TestRunStatus } from '../types';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ConfirmationModal from '../components/ConfirmationModal';
import TestRunForm from '../components/TestRunForm';

const TestRunStatusBadge: React.FC<{ status: TestRunStatus }> = ({ status }) => {
    const colors: Record<TestRunStatus, string> = {
        [TestRunStatus.NotStarted]: 'bg-gray-100 text-gray-800',
        [TestRunStatus.InProgress]: 'bg-blue-100 text-blue-800',
        [TestRunStatus.Completed]: 'bg-green-100 text-green-800',
        [TestRunStatus.OnHold]: 'bg-yellow-100 text-yellow-800',
        [TestRunStatus.Cancelled]: 'bg-red-100 text-red-800',
    };
    return <span className={`px-2 py-1 text-xs font-medium rounded-full ${colors[status]}`}>{status}</span>
}

const ProgressBar: React.FC<{ stats: { total: number, passed: number, failed: number, blocked: number, notRun: number } }> = ({ stats }) => {
    if (stats.total === 0) return <div className="h-2 bg-gray-200 rounded-full"></div>;
    
    const passedWidth = (stats.passed / stats.total) * 100;
    const failedWidth = (stats.failed / stats.total) * 100;
    const blockedWidth = (stats.blocked / stats.total) * 100;

    return (
        <div className="flex h-2 bg-gray-200 rounded-full overflow-hidden">
            <div style={{ width: `${passedWidth}%` }} className="bg-success"></div>
            <div style={{ width: `${failedWidth}%` }} className="bg-error"></div>
            <div style={{ width: `${blockedWidth}%` }} className="bg-warning"></div>
        </div>
    );
}

const TestRuns: React.FC = () => {
    const { state, dispatch } = useData();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTestRun, setEditingTestRun] = useState<TestRun | null>(null);
    const [deletingTestRun, setDeletingTestRun] = useState<TestRun | null>(null);
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
    
    const testRunStats = useMemo(() => {
        return state.testRuns.map(run => {
            const total = run.testCases.length;
            const passed = run.testCases.filter(tc => tc.status === Status.Pass).length;
            const failed = run.testCases.filter(tc => tc.status === Status.Fail).length;
            const blocked = run.testCases.filter(tc => tc.status === Status.Blocked).length;
            const notRun = run.testCases.filter(tc => tc.status === Status.NotRun).length;
            const projectName = state.projects.find(p => p.id === run.projectId)?.name || 'N/A';
            return { run, stats: { total, passed, failed, blocked, notRun }, projectName };
        });
    }, [state.testRuns, state.projects]);

    const openEditModal = (testRun: TestRun) => {
        setEditingTestRun(testRun);
        setIsModalOpen(true);
        setActiveDropdown(null);
    }
    
    const closeModal = () => {
        setEditingTestRun(null);
        setIsModalOpen(false);
    }
    
    const handleDelete = (testRun: TestRun) => {
        setDeletingTestRun(testRun);
        setActiveDropdown(null);
    };

    const confirmDelete = () => {
        if (deletingTestRun) {
            dispatch({ type: 'DELETE_TESTRUN', payload: deletingTestRun.id });
            setDeletingTestRun(null);
        }
    }
    
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-text-primary">Test Runs</h1>
                <Button onClick={() => setIsModalOpen(true)}>
                    <Plus size={18} />
                    Create Test Run
                </Button>
            </div>
            {state.testRuns.length === 0 ? (
                <div className="text-center py-20 bg-surface rounded-lg border border-gray-200">
                    <Play size={64} className="mx-auto text-gray-400" />
                    <h2 className="mt-4 text-xl font-semibold text-text-primary">No Test Runs Found</h2>
                    <p className="mt-2 text-text-secondary">Create a test run to start executing your test cases.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {testRunStats.map(({ run, stats, projectName }) => (
                         <div key={run.id} className="bg-surface border border-gray-200 shadow-sm rounded-lg p-5 flex flex-col justify-between">
                            <div>
                                <div className="flex justify-between items-start">
                                    <Link to={`/test-runs/${run.id}`} className="text-lg font-semibold text-primary hover:underline pr-2">{run.name}</Link>
                                    <div className="relative">
                                        <button onClick={() => setActiveDropdown(activeDropdown === run.id ? null : run.id)} className="text-gray-500 hover:text-gray-700">
                                            <MoreVertical size={20} />
                                        </button>
                                        {activeDropdown === run.id && (
                                            <div className="absolute right-0 mt-2 w-48 bg-surface rounded-md shadow-lg z-10 border border-gray-200">
                                                <button onClick={() => openEditModal(run)} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-text-primary hover:bg-gray-100">
                                                    <Edit size={14} /> Edit
                                                </button>
                                                <button onClick={() => handleDelete(run)} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-gray-100">
                                                    <Trash2 size={14} /> Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="mt-2">
                                    <TestRunStatusBadge status={run.status} />
                                </div>
                                <div className="space-y-1 text-sm text-text-secondary mt-3">
                                    <p className="flex items-center gap-2"><Briefcase size={14} /> {projectName}</p>
                                    <p className="flex items-center gap-2"><UserIcon size={14} /> {run.assignee || 'Unassigned'}</p>
                                </div>
                            </div>
                            <div className="mt-4">
                                <ProgressBar stats={stats} />
                                <div className="flex justify-between text-xs text-text-secondary mt-2">
                                    <span>{stats.total - stats.notRun}/{stats.total} Executed</span>
                                    <div className="flex gap-2">
                                        <span className="text-success font-semibold">{stats.passed}</span>
                                        <span className="text-error font-semibold">{stats.failed}</span>
                                        <span className="text-warning font-semibold">{stats.blocked}</span>
                                        <span className="text-gray-400">{stats.notRun}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal isOpen={isModalOpen} onClose={closeModal} title={editingTestRun ? 'Edit Test Run' : 'Create Test Run'}>
                <TestRunForm 
                    testRun={editingTestRun} 
                    onDone={closeModal} 
                    projects={state.projects}
                    users={state.users}
                />
            </Modal>
            
            <ConfirmationModal 
                isOpen={!!deletingTestRun}
                onClose={() => setDeletingTestRun(null)}
                onConfirm={confirmDelete}
                title="Delete Test Run"
                message={`Are you sure you want to delete the test run "${deletingTestRun?.name}"?`}
            />
        </div>
    );
};

export default TestRuns;