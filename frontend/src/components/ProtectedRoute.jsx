import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ children, roles = [] }) => {
  const { token, user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/prijava" replace />;
  }

  if (roles.length > 0 && user && !roles.includes(user.role)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-neutral-900 mb-4">
            Pristup odbijen
          </h1>
          <p className="text-neutral-600 mb-6">
            Nemate dozvolu za pristup ovoj stranici.
          </p>
          <button
            onClick={() => window.history.back()}
            className="btn-primary"
          >
            Nazad
          </button>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
