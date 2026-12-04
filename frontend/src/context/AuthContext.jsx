import React, { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [expert, setExpert] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('cg_user');
    const storedAdmin = localStorage.getItem('cg_admin');
    if (storedUser) setUser(JSON.parse(storedUser));
    if (storedAdmin) setAdmin(JSON.parse(storedAdmin));
    const storedExpert = localStorage.getItem('cg_expert');
    if (storedExpert) setExpert(JSON.parse(storedExpert));
  }, []);

  function loginUser(token, userData) {
    localStorage.setItem('cg_user_token', token);
    localStorage.setItem('cg_user', JSON.stringify(userData));
    setUser(userData);
  }

  function logoutUser() {
    localStorage.removeItem('cg_user_token');
    localStorage.removeItem('cg_user');
    setUser(null);
  }

  function loginAdmin(token, adminData) {
    localStorage.setItem('cg_admin_token', token);
    localStorage.setItem('cg_admin', JSON.stringify(adminData));
    setAdmin(adminData);
  }

  function logoutAdmin() {
    localStorage.removeItem('cg_admin_token');
    localStorage.removeItem('cg_admin');
    setAdmin(null);
  }

  function loginExpert(token, expertData) {
    localStorage.setItem('cg_expert_token', token);
    localStorage.setItem('cg_expert', JSON.stringify(expertData));
    setExpert(expertData);
  }

  function logoutExpert() {
    localStorage.removeItem('cg_expert_token');
    localStorage.removeItem('cg_expert');
    setExpert(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        admin,
        expert,
        loginUser,
        logoutUser,
        loginAdmin,
        logoutAdmin,
        loginExpert,
        logoutExpert,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
