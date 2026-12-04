import React from 'react';
import { Navigate } from 'react-router-dom';

export default function AdminProtectedRoute({ children }) {
  const hasToken = localStorage.getItem('cg_admin_token');

  if (!hasToken) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}
