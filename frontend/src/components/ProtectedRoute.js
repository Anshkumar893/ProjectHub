import React, { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const [checkComplete, setCheckComplete] = useState(location.state?.user ? true : false);

  useEffect(() => {
    // If user data passed from AuthCallback, skip waiting
    if (location.state?.user) {
      setCheckComplete(true);
      return;
    }

    // Wait for auth check to complete
    if (!loading) {
      setCheckComplete(true);
    }
  }, [loading, location.state]);

  // Show loading while checking authentication
  if (!checkComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070709]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-[#00E5FF] border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-white/60">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
