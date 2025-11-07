import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DataProvider, useData } from './context/DataContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import TestRuns from './pages/TestRuns';
import TestRunDetail from './pages/TestRunDetail';
import Defects from './pages/Defects';
import Requirements from './pages/Requirements';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Users from './pages/Users';
import TestPlans from './pages/TestPlans';
import Login from './pages/Login';

const ProtectedRoutes: React.FC = () => {
    const { state } = useData();

    if (!state.currentUser) {
        return <Navigate to="/login" />;
    }

    return (
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:projectId" element={<ProjectDetail />} />
            <Route path="/test-runs" element={<TestRuns />} />
            <Route path="/test-runs/:testRunId" element={<TestRunDetail />} />
            <Route path="/defects" element={<Defects />} />
            <Route path="/requirements" element={<Requirements />} />
            <Route path="/test-plans" element={<TestPlans />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/users" element={<Users />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Layout>
    );
};


const App: React.FC = () => {
  return (
    <DataProvider>
      <HashRouter>
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </HashRouter>
    </DataProvider>
  );
};

export default App;