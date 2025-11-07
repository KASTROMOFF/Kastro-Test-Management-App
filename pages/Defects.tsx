import React, { useState, useMemo } from 'react';
import { Bug, Plus } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Defect, DefectStatus, Priority, UserRole } from '../types';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import DefectForm from '../components/DefectForm';

const DefectCard: React.FC<{ defect: Defect, onDragStart: (e: React.DragEvent, defect: Defect) => void, onClick: () => void, isDraggable: boolean }> = ({ defect, onDragStart, onClick, isDraggable }) => (
    <div 
        draggable={isDraggable}
        onDragStart={isDraggable ? (e) => onDragStart(e, defect) : undefined}
        onClick={onClick}
        className={`bg-surface p-3 rounded-lg shadow-sm border border-gray-200 ${isDraggable ? 'cursor-grab hover:shadow-md' : 'cursor-pointer hover:shadow-md'}`}
    >
        <p className="font-semibold text-sm text-text-primary">{defect.title}</p>
        <div className="flex justify-between items-center mt-2">
            <span className="text-xs text-text-secondary">{defect.priority} / {defect.severity}</span>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-200">{defect.assignee || 'N/A'}</span>
        </div>
    </div>
);


const Defects: React.FC = () => {
    const { state, dispatch } = useData();
    const { currentUser } = state;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingDefect, setEditingDefect] = useState<Defect | null>(null);

    const columns: DefectStatus[] = [DefectStatus.Open, DefectStatus.InProgress, DefectStatus.Resolved, DefectStatus.Closed];

    const defectsByStatus = useMemo(() => {
        return state.defects.reduce((acc, defect) => {
            (acc[defect.status] = acc[defect.status] || []).push(defect);
            return acc;
        }, {} as Record<DefectStatus, Defect[]>);
    }, [state.defects]);

    const canEditDefect = (defect: Defect) => {
        if (!currentUser) return false;
        return currentUser.role === UserRole.Admin || currentUser.role === UserRole.TestManager || defect.assignee === currentUser.name;
    };

    const handleDragStart = (e: React.DragEvent, defect: Defect) => {
        e.dataTransfer.setData("defectId", defect.id);
    };

    const handleDrop = (e: React.DragEvent, newStatus: DefectStatus) => {
        e.preventDefault();
        const defectId = e.dataTransfer.getData("defectId");
        const defect = state.defects.find(d => d.id === defectId);
        if (defect && defect.status !== newStatus && canEditDefect(defect)) {
            dispatch({ type: 'UPDATE_DEFECT', payload: { ...defect, status: newStatus } });
        }
    };
    
    const openEditModal = (defect: Defect) => {
        setEditingDefect(defect);
        setIsModalOpen(true);
    }
    
    const closeModal = () => {
        setEditingDefect(null);
        setIsModalOpen(false);
    }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-text-primary">Defects Board</h1>
        <Button onClick={() => { setEditingDefect(null); setIsModalOpen(true); }}>
            <Plus size={18} />
            Create Defect
        </Button>
      </div>
      
      <div className="w-full overflow-x-auto pb-4">
        <div className="grid grid-cols-4 gap-4 min-w-[1000px]">
            {columns.map(status => (
                <div key={status} 
                     className="bg-gray-100 rounded-lg p-3"
                     onDragOver={(e) => e.preventDefault()}
                     onDrop={(e) => handleDrop(e, status)}
                >
                    <h3 className="font-semibold text-text-secondary mb-3 px-1">{status} ({defectsByStatus[status]?.length || 0})</h3>
                    <div className="space-y-3 h-[60vh] overflow-y-auto pr-1">
                        {defectsByStatus[status]?.sort((a,b) => a.title.localeCompare(b.title)).map(defect => (
                            <DefectCard 
                                key={defect.id} 
                                defect={defect} 
                                onDragStart={handleDragStart} 
                                onClick={() => openEditModal(defect)}
                                isDraggable={canEditDefect(defect)}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
      </div>


      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingDefect ? 'Edit Defect' : 'Create Defect'}>
          <DefectForm 
            defect={editingDefect} 
            onDone={closeModal} 
            allDefects={state.defects}
          />
      </Modal>
    </div>
  );
};

export default Defects;