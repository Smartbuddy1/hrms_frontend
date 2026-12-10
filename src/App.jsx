import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout, { LocalPreviewLayout } from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard, { LocalDashboard } from './pages/Dashboard';
import { EmployeeDirectory, EmployeeDetails, MyProfile } from './pages/Employees';
import { CandidateDirectory, CandidateProfile } from './pages/Recruitment';
import Onboarding from './pages/Onboarding';
import Attendance from './pages/Attendance';
import Resignations from './pages/Resignations';
import ResumeMatching from './pages/ResumeMatching';
import Settings from './pages/Settings';
import PublicMedicalLeave from './pages/MedicalLeave';

const localPreview = import.meta.env.DEV && import.meta.env.VITE_HRMS_LOCAL_PREVIEW === 'true' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

export default function App() {
  return (
    <Router basename={import.meta.env.BASE_URL}>
      {localPreview ? (
        <Routes>
          <Route element={<LocalPreviewLayout />}>
            <Route path="/dashboard" element={<LocalDashboard />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      ) : <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/medical-leave-request" element={<PublicMedicalLeave />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="employees" element={<ProtectedRoute hr><EmployeeDirectory /></ProtectedRoute>} />
            <Route path="employees/:id" element={<ProtectedRoute hr><EmployeeDetails key="view" /></ProtectedRoute>} />
            <Route path="employees/:id/edit" element={<ProtectedRoute hr><EmployeeDetails key="edit" edit /></ProtectedRoute>} />
            <Route path="recruitment" element={<ProtectedRoute hr><CandidateDirectory /></ProtectedRoute>} />
            <Route path="recruitment/:id" element={<ProtectedRoute hr><CandidateProfile /></ProtectedRoute>} />
            <Route path="onboarding" element={<ProtectedRoute hr><Onboarding /></ProtectedRoute>} />
            <Route path="documents" element={<Onboarding />} />
            <Route path="profile" element={<MyProfile />} />
            <Route path="leave" element={<Attendance key="leave" module="leave" />} />
            <Route path="od" element={<Attendance key="od" module="od" />} />
            <Route path="resignations" element={<ProtectedRoute hr><Resignations /></ProtectedRoute>} />
            <Route path="resume-matching" element={<ProtectedRoute hr><ResumeMatching /></ProtectedRoute>} />
            {/* Settings data and write operations are protected by requireHR on the API. */}
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>}
    </Router>
  );
}
