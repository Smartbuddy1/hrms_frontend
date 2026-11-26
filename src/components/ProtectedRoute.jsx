import React from 'react';
import { Navigate } from 'react-router-dom';
import { hrRole, useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, hr = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen" role="status">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (hr && !hrRole(user)) return <Navigate to="/dashboard" replace />;
  return children;
}
