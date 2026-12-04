import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Header from './components/Header.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminProtectedRoute from './components/AdminProtectedRoute.jsx';
import ExpertProtectedRoute from './components/ExpertProtectedRoute.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import SubmitIncident from './pages/SubmitIncident.jsx';
import IncidentResult from './pages/IncidentResult.jsx';
import RequestExpert from './pages/RequestExpert.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import ExpertLogin from './pages/ExpertLogin.jsx';
import ExpertDashboard from './pages/ExpertDashboard.jsx';
import MyIncidents from './pages/MyIncidents.jsx';

export default function App() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/request-expert" element={<RequestExpert />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/expert/login" element={<ExpertLogin />} />

        <Route
          path="/submit-incident"
          element={
            <ProtectedRoute>
              <SubmitIncident />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-incidents"
          element={
            <ProtectedRoute>
              <MyIncidents />
            </ProtectedRoute>
          }
        />
        <Route
          path="/expert/dashboard"
          element={
            <ExpertProtectedRoute>
              <ExpertDashboard />
            </ExpertProtectedRoute>
          }
        />
        <Route
          path="/incident-result/:id"
          element={
            <ProtectedRoute>
              <IncidentResult />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <AdminProtectedRoute>
              <AdminDashboard />
            </AdminProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}
