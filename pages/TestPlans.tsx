import React, { useState } from 'react';
import { Calendar, Plus, Edit, Trash2, MoreVertical, Play, Copy } from 'lucide-react';
import { useData } from '../context/DataContext';
import { TestPlan } from '../types';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ConfirmationModal from '../components/ConfirmationModal';
import TestPlanForm from '../components/TestPlanForm';
import TestRunForm from '../components/TestRunForm';

const prebuiltTestPlans = [
    { name: "User Account & Identity Management Test Plan", description: "Account creation, login, logout, MFA, SSO, role-based access control, password policy." },
    { name: "Subscription & Licensing Test Plan", description: "Trial activation, license assignment, upgrade/downgrade, renewal, expiration behavior." },
    { name: "Payment & Billing Test Plan", description: "Payment gateway validation, invoice generation, taxation rules, refunds, payment failure retries." },
    { name: "Organization / Tenant Configuration Test Plan", description: "Creating org units, departments, business rules, permission groups." },
    { name: "Product Configuration Test Plan", description: "Global settings, region settings, SMTP/Exchange/Entra ID configuration, policy enforcement." },
    { name: "UI & User Experience Test Plan", description: "Layout correctness, responsive design, dark mode, accessibility, language localization." },
    { name: "Integration Test Plan", description: "Microsoft 365, Azure AD, Outlook, Gmail, Teams, LDAP, PowerShell/CLI/API integrations." },
    { name: "Role & Access Permission Test Plan", description: "Admin rights, read-only users, delegated access, audit visibility limits." },
    { name: "Data Import / Export Test Plan", description: "Contacts, mail, directories, logs, CSV import, PST data, user lists." },
    { name: "Notification & Alert Test Plan", description: "Email alerts, system warnings, status updates, error reporting." },
    { name: "Logs & Audit Trail Test Plan", description: "Change history, admin edits, access logs, export logs for compliance." },
    { name: "Security & Data Protection Test Plan", description: "Encryption, TLS, OAuth scopes, key management, secure token handling, penetration scenarios." },
    { name: "Performance & Load Test Plan", description: "High concurrency, large dataset processing, throttling, server response under load." },
    { name: "Backup, Recovery & Disaster Readiness Test Plan", description: "Restore verification, rollback steps, failover site testing." },
    { name: "Data Integrity Test Plan", description: "Validation that no data is lost, duplicated, or altered incorrectly." },
    { name: "Compliance & Legal Test Plan", description: "GDPR, HIPAA (if applicable), email disclaimer enforcement, privacy policies." },
    { name: "API Test Plan", description: "Endpoint stability, rate limits, token expiration handling, CLI workflows." },
    { name: "Multi-Client / Cross-Platform Test Plan", description: "Windows, Mac, Linux, Android, iOS, browsers (Chrome, Edge, Safari, Firefox)." },
    { name: "Release Version Upgrade / Patch Test Plan", description: "Update process testing, rollback safety, old version compatibility." },
    { name: "Support & SLA Operations Test Plan", description: "Ticket handling flow, support readiness, escalation matrix." },
    { name: "Business Continuity & Go-Live Readiness Test Plan", description: "Cutover validation, communication workflow, fallback plan." },
    { name: "Post-Deployment Monitoring Test Plan", description: "Health monitoring, log review, user acceptance confirmation after rollout." }
];


const TestPlans: React.FC = () => {
    const { state, dispatch } = useData();
    const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
    const [isRunModalOpen, setIsRunModalOpen] = useState(false);
    
    const [editingTestPlan, setEditingTestPlan] = useState<TestPlan | null>(null);
    const [deletingTestPlan, setDeletingTestPlan] = useState<TestPlan | null>(null);
    const [planToRun, setPlanToRun] = useState<TestPlan | null>(null);
    const [templateToUse, setTemplateToUse] = useState<{name: string, description: string} | null>(null);
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

    const openEditModal = (testPlan: TestPlan) => {
        setEditingTestPlan(testPlan);
        setIsPlanModalOpen(true);
        setActiveDropdown(null);
    }
    
    const closePlanModal = () => {
        setEditingTestPlan(null);
        setTemplateToUse(null);
        setIsPlanModalOpen(false);
    }
    
    const openRunModal = (testPlan: TestPlan) => {
        setPlanToRun(testPlan);
        setIsRunModalOpen(true);
        setActiveDropdown(null);
    }
    
    const closeRunModal = () => {
        setPlanToRun(null);
        setIsRunModalOpen(false);
    }

    const confirmDelete = () => {
        if (deletingTestPlan) {
            dispatch({ type: 'DELETE_TESTPLAN', payload: deletingTestPlan.id });
            setDeletingTestPlan(null);
        }
    }
    
    const handleUseTemplate = (template: {name: string, description: string}) => {
        setTemplateToUse(template);
        setIsPlanModalOpen(true);
    }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Test Plans</h1>
        <Button onClick={() => setIsPlanModalOpen(true)}>
            <Plus size={18} />
            Create Test Plan
        </Button>
      </div>
      {state.testPlans.length === 0 ? (
        <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-lg shadow">
            <Calendar size={56} className="mx-auto text-gray-400" />
            <h2 className="mt-4 text-xl font-semibold text-gray-700 dark:text-gray-200">No Custom Test Plans Yet</h2>
            <p className="mt-2 text-gray-500 dark:text-gray-400">Create a new plan or use one of the templates below to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {state.testPlans.map(tp => (
                <div key={tp.id} className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-5 flex flex-col justify-between">
                    <div>
                        <div className="flex justify-between items-start">
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-white pr-2">{tp.name}</h3>
                             <div className="relative">
                                <button onClick={() => setActiveDropdown(activeDropdown === tp.id ? null : tp.id)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                    <MoreVertical size={20} />
                                </button>
                                {activeDropdown === tp.id && (
                                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg z-10">
                                        <button onClick={() => openEditModal(tp)} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                                            <Edit size={14} /> Edit
                                        </button>
                                        <button onClick={() => setDeletingTestPlan(tp)} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-600">
                                            <Trash2 size={14} /> Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">{tp.description || 'No description'}</p>
                    </div>
                    <div className="mt-4">
                        <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">{tp.testCaseIds.length} test cases included</div>
                        <Button onClick={() => openRunModal(tp)} className="w-full"><Play size={16}/> Create Test Run</Button>
                    </div>
                </div>
            ))}
        </div>
      )}

      {/* Templates Section */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Quick-Start Templates</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {prebuiltTestPlans.map((template, index) => (
                 <div key={index} className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-5 flex flex-col justify-between">
                    <div>
                         <h3 className="text-md font-semibold text-gray-800 dark:text-white">{template.name}</h3>
                         <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 line-clamp-3">{template.description}</p>
                    </div>
                     <div className="mt-4">
                        <Button onClick={() => handleUseTemplate(template)} variant="secondary" className="w-full"><Copy size={14}/> Use Template</Button>
                    </div>
                 </div>
            ))}
        </div>
      </div>

        <Modal isOpen={isPlanModalOpen} onClose={closePlanModal} title={editingTestPlan ? 'Edit Test Plan' : 'Create Test Plan'}>
            <TestPlanForm 
                testPlan={editingTestPlan} 
                onDone={closePlanModal} 
                projects={state.projects}
                template={templateToUse}
            />
        </Modal>
        
         <Modal isOpen={isRunModalOpen} onClose={closeRunModal} title="Create Test Run from Plan">
            <TestRunForm
                testRun={null}
                onDone={closeRunModal}
                projects={state.projects}
                users={state.users}
                planToRun={planToRun}
             />
        </Modal>
        
        <ConfirmationModal 
            isOpen={!!deletingTestPlan}
            onClose={() => setDeletingTestPlan(null)}
            onConfirm={confirmDelete}
            title="Delete Test Plan"
            message={`Are you sure you want to delete the test plan "${deletingTestPlan?.name}"?`}
        />
    </div>
  );
};

export default TestPlans;
