import React, { createContext, useReducer, useEffect, useContext, ReactNode, Dispatch } from 'react';
import { AppState, Action, Project, Section, TestCase, Status, TestRunStatus, User } from '../types';

const initialState: AppState = {
  projects: [],
  testRuns: [],
  defects: [],
  requirements: [],
  testPlans: [],
  users: [],
  settings: { appName: 'QA Matrix' },
  currentUser: null,
};

const dataReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'LOAD_STATE':
      return { ...state, ...action.payload };
    case 'LOGIN':
        return { ...state, currentUser: action.payload };
    case 'LOGOUT':
        return { ...state, currentUser: null };
    case 'REGISTER_USER':
        return { ...state, users: [...state.users, action.payload] };
    case 'UPDATE_SETTINGS':
        return { ...state, settings: action.payload };
    case 'ADD_PROJECT':
      return { ...state, projects: [...state.projects, action.payload] };
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map(p => p.id === action.payload.id ? action.payload : p),
      };
    case 'DELETE_PROJECT': {
        const projectIdToDelete = action.payload;
        return {
            ...state,
            projects: state.projects.filter(p => p.id !== projectIdToDelete),
            testRuns: state.testRuns.filter(tr => tr.projectId !== projectIdToDelete),
            testPlans: state.testPlans.filter(tp => tp.projectId !== projectIdToDelete),
            // Assuming defects are not directly linked to projects in the Defect interface. If they were, you'd filter them too.
      };
    }
    case 'ADD_SECTION': {
        const { projectId, section } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p => 
                p.id === projectId ? { ...p, sections: [...p.sections, section] } : p
            )
        };
    }
    case 'UPDATE_SECTION': {
        const { projectId, section } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p =>
                p.id === projectId
                    ? { ...p, sections: p.sections.map(s => s.id === section.id ? section : s) }
                    : p
            )
        };
    }
    case 'DELETE_SECTION': {
        const { projectId, sectionId } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p =>
                p.id === projectId
                    ? { ...p, sections: p.sections.filter(s => s.id !== sectionId) }
                    : p
            )
        };
    }
    case 'ADD_TEST_CASE': {
        const { projectId, sectionId, testCase } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p =>
                p.id === projectId
                    ? { ...p, sections: p.sections.map(s =>
                        s.id === sectionId ? { ...s, testCases: [...s.testCases, testCase] } : s
                    )}
                    : p
            )
        };
    }
    case 'UPDATE_TEST_CASE': {
        const { projectId, sectionId, testCase, newSectionId } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p => {
                if (p.id !== projectId) return p;
                
                let updatedSections = p.sections;

                // If section is changed, move it.
                if (newSectionId && sectionId !== newSectionId) {
                    let testCaseToMove: TestCase | undefined;
                    // Remove from source section
                    updatedSections = updatedSections.map(s => {
                        if (s.id === sectionId) {
                            testCaseToMove = s.testCases.find(tc => tc.id === testCase.id);
                            return { ...s, testCases: s.testCases.filter(tc => tc.id !== testCase.id) };
                        }
                        return s;
                    });
                    // Add updated test case to destination section
                    if (testCaseToMove) {
                        updatedSections = updatedSections.map(s => {
                            if (s.id === newSectionId) {
                                return { ...s, testCases: [...s.testCases, testCase] };
                            }
                            return s;
                        });
                    }
                } else { // Just update in place
                    updatedSections = updatedSections.map(s => {
                        if (s.id === sectionId) {
                             return { ...s, testCases: s.testCases.map(tc => tc.id === testCase.id ? testCase : tc) };
                        }
                        return s;
                    });
                }
                
                return { ...p, sections: updatedSections };
            })
        };
    }
    case 'DELETE_TEST_CASE': {
        const { projectId, sectionId, testCaseId } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p =>
                p.id === projectId
                    ? { ...p, sections: p.sections.map(s =>
                        s.id === sectionId ? { ...s, testCases: s.testCases.filter(tc => tc.id !== testCaseId) } : s
                    )}
                    : p
            )
        };
    }
    case 'ADD_TEST_SUITE': {
        const { projectId, sectionName, testCases } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p => {
                if (p.id !== projectId) return p;

                let targetSection = p.sections.find(s => s.name.toLowerCase() === sectionName.toLowerCase());
                let updatedSections = p.sections;

                // If section doesn't exist, create it
                if (!targetSection) {
                    targetSection = {
                        id: `SEC-${Date.now()}`,
                        name: sectionName,
                        testCases: [],
                    };
                    updatedSections = [...p.sections, targetSection];
                }

                const newTestCases: TestCase[] = testCases.map((tc, index) => ({
                    ...tc,
                    id: `TC-${Date.now()}-${index}`,
                    status: Status.NotRun,
                    assignee: null,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                }));

                // Add test cases to the target section
                updatedSections = updatedSections.map(s => 
                    s.id === targetSection!.id 
                        ? { ...s, testCases: [...s.testCases, ...newTestCases] } 
                        : s
                );

                return { ...p, sections: updatedSections };
            })
        };
    }
    case 'ADD_BATCH_TEST_CASES': {
        const { projectId, sectionId, testCases } = action.payload;
        return {
            ...state,
            projects: state.projects.map(p => {
                if (p.id !== projectId) return p;

                const newTestCases: TestCase[] = testCases.map((tc, index) => ({
                    ...tc,
                    id: `TC-${Date.now()}-${index}`,
                    status: Status.NotRun,
                    assignee: null,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                }));

                const updatedSections = p.sections.map(s => {
                    if (s.id !== sectionId) return s;
                    return { ...s, testCases: [...s.testCases, ...newTestCases] };
                });
                
                return { ...p, sections: updatedSections };
            })
        };
    }
    // Test Runs
    case 'ADD_TESTRUN':
        return { ...state, testRuns: [...state.testRuns, action.payload] };
    case 'UPDATE_TESTRUN':
        return { ...state, testRuns: state.testRuns.map(tr => tr.id === action.payload.id ? action.payload : tr) };
    case 'DELETE_TESTRUN':
        return { ...state, testRuns: state.testRuns.filter(tr => tr.id !== action.payload) };
    case 'UPDATE_TESTRUN_TESTCASE_STATUS': {
        const { testRunId, testCaseId, status } = action.payload;
        return {
            ...state,
            testRuns: state.testRuns.map(run => {
                if (run.id === testRunId) {
                    const updatedTestCases = run.testCases.map(tc => 
                        tc.id === testCaseId ? { ...tc, status } : tc
                    );
                    
                    const total = updatedTestCases.length;
                    const notRun = updatedTestCases.filter(tc => tc.status === Status.NotRun).length;

                    let newStatus = run.status;
                    if (notRun === 0) {
                        newStatus = TestRunStatus.Completed;
                    } else if (notRun < total) {
                        newStatus = TestRunStatus.InProgress;
                    } else {
                        newStatus = TestRunStatus.NotStarted;
                    }

                    return { ...run, testCases: updatedTestCases, status: newStatus };
                }
                return run;
            })
        };
    }
    
    // Defects
    case 'ADD_DEFECT':
        return { ...state, defects: [...state.defects, action.payload] };
    case 'UPDATE_DEFECT':
        return { ...state, defects: state.defects.map(d => d.id === action.payload.id ? action.payload : d) };
    case 'DELETE_DEFECT':
        return { ...state, defects: state.defects.filter(d => d.id !== action.payload) };

    // Requirements
    case 'ADD_REQUIREMENT':
        return { ...state, requirements: [...state.requirements, action.payload] };
    case 'UPDATE_REQUIREMENT':
        return { ...state, requirements: state.requirements.map(r => r.id === action.payload.id ? action.payload : r) };
    case 'DELETE_REQUIREMENT':
        return { ...state, requirements: state.requirements.filter(r => r.id !== action.payload) };
        
    // Test Plans
    case 'ADD_TESTPLAN':
        return { ...state, testPlans: [...state.testPlans, action.payload] };
    case 'UPDATE_TESTPLAN':
        return { ...state, testPlans: state.testPlans.map(tp => tp.id === action.payload.id ? action.payload : tp) };
    case 'DELETE_TESTPLAN':
        return { ...state, testPlans: state.testPlans.filter(tp => tp.id !== action.payload) };

    // Users
    case 'ADD_USER':
        return { ...state, users: [...state.users, action.payload] };
    case 'UPDATE_USER':
        return { ...state, users: state.users.map(u => u.id === action.payload.id ? action.payload : u) };
    case 'DELETE_USER':
        return { ...state, users: state.users.filter(u => u.id !== action.payload) };

    default:
      return state;
  }
};

const DataContext = createContext<{ state: AppState; dispatch: Dispatch<Action> }>({
  state: initialState,
  dispatch: () => null,
});

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(dataReducer, initialState);
  const [isLoaded, setIsLoaded] = React.useState(false);

  useEffect(() => {
    try {
      const storedState = window.localStorage.getItem('qaMatrixData');
      if (storedState) {
        const parsedState = JSON.parse(storedState);
        dispatch({ type: 'LOAD_STATE', payload: parsedState });
      }
      const storedUser = window.localStorage.getItem('qaMatrixCurrentUser');
      if (storedUser) {
        dispatch({ type: 'LOGIN', payload: JSON.parse(storedUser) });
      }
    } catch (error) {
      console.error("Failed to load state from localStorage", error);
    } finally {
        setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      const stateToSave: Partial<AppState> = { ...state };
      delete stateToSave.currentUser;

      window.localStorage.setItem('qaMatrixData', JSON.stringify(stateToSave));

      if (state.currentUser) {
        window.localStorage.setItem('qaMatrixCurrentUser', JSON.stringify(state.currentUser));
      } else {
        window.localStorage.removeItem('qaMatrixCurrentUser');
      }
    } catch (error) {
      console.error("Failed to save state to localStorage", error);
    }
  }, [state, isLoaded]);

  return (
    <DataContext.Provider value={{ state, dispatch }}>
      {isLoaded ? children: null}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);