import React from 'react';
import { Navigate } from 'react-router-dom';

export default function ExpertProtectedRoute({ children }) {
  const hasToken = localStorage.getItem('cg_expert_token');

  if (!hasToken) {
    return <Navigate to="/expert/login" replace />;
  }
  return children;
}
