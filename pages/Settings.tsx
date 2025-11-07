import React, { useState, useRef } from 'react';
import { Upload, Download, Trash2, AlertTriangle } from 'lucide-react';
import { useData } from '../context/DataContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ConfirmationModal from '../components/ConfirmationModal';

const Settings: React.FC = () => {
    const { state, dispatch } = useData();
    const [appName, setAppName] = useState(state.settings.appName);
    const [isClearModalOpen, setIsClearModalOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAppNameSave = () => {
        dispatch({ type: 'UPDATE_SETTINGS', payload: { ...state.settings, appName } });
        alert('App name updated!');
    };

    const handleExportData = () => {
        const dataStr = JSON.stringify(state, null, 2);
        const dataBlob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `qa_matrix_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedState = JSON.parse(e.target?.result as string);
                // Basic validation
                if (importedState.projects && importedState.users) {
                     if(window.confirm("Are you sure you want to import this data? This will overwrite all current data.")) {
                        dispatch({ type: 'LOAD_STATE', payload: importedState });
                        alert('Data imported successfully!');
                     }
                } else {
                    throw new Error('Invalid data file format.');
                }
            } catch (error) {
                alert(`Error importing data: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        };
        reader.readAsText(file);
    };
    
    const handleClearData = () => {
        // A simple way to reset state
        window.localStorage.removeItem('qaMatrixData');
        window.localStorage.removeItem('qaMatrixCurrentUser');
        window.location.reload();
    }

    return (
        <div>
            <h1 className="text-3xl font-bold text-text-primary mb-6">Settings</h1>
            <div className="space-y-8">
                <Card title="General">
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="appName" className="block text-sm font-medium text-text-primary">Application Name</label>
                            <input
                                id="appName"
                                type="text"
                                value={appName}
                                onChange={(e) => setAppName(e.target.value)}
                                className="mt-1 block w-full md:w-1/2 px-3 py-2 bg-surface border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            />
                        </div>
                        <Button onClick={handleAppNameSave}>Save Changes</Button>
                    </div>
                </Card>

                 <Card title="Data Management">
                    <div className="space-y-4">
                        <div className="flex flex-wrap gap-4">
                             <Button onClick={handleExportData} variant="secondary">
                                <Download size={16} /> Export Data
                            </Button>
                             <Button onClick={handleImportClick} variant="secondary">
                                <Upload size={16} /> Import Data
                            </Button>
                             <input type="file" ref={fileInputRef} onChange={handleImportData} accept="application/json" className="hidden"/>
                        </div>
                        <div className="mt-6 p-4 border-l-4 border-red-500 bg-red-50">
                            <div className="flex items-start">
                                <div className="flex-shrink-0">
                                    <AlertTriangle className="h-5 w-5 text-red-400" aria-hidden="true" />
                                </div>
                                <div className="ml-3">
                                    <h3 className="text-md font-medium text-red-800">Danger Zone</h3>
                                    <div className="mt-2 text-sm text-red-700">
                                        <p>Clearing all data is an irreversible action. All your projects, test cases, and other information will be permanently deleted.</p>
                                    </div>
                                    <Button onClick={() => setIsClearModalOpen(true)} variant="danger" className="mt-4">
                                        <Trash2 size={16}/> Clear All Data
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>
            <ConfirmationModal
                isOpen={isClearModalOpen}
                onClose={() => setIsClearModalOpen(false)}
                onConfirm={handleClearData}
                title="Clear All Application Data"
                message="Are you absolutely sure you want to delete all data? This action cannot be undone."
            />
        </div>
    );
};

export default Settings;