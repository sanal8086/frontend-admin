import React, { useState } from 'react';
import { Hospital } from 'lucide-react';
import Login from '../Auth/Login';

/**
 * Admin Landing Page
 * Displays a welcoming hero and a login modal (no Register button).
 * After successful login, the parent App component will render the appropriate
 * admin dashboard based on the authenticated user's role.
 */
const LandingPage = () => {
  const [showLogin, setShowLogin] = useState(true);
  const handleLoginSuccess = () => {
    // Placeholder – App component will react to auth state change.
  };
  const closeModal = () => setShowLogin(false);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Branding */}
      <div className="mb-8 text-center">
        <Hospital className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-white">Staff Portal</h1>
        <p className="text-slate-400 mt-2">Login for Doctors and Administrators</p>
      </div>

      {/* Login Modal */}
      {showLogin && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50">
          <div className="w-full max-w-md bg-slate-900 p-8 rounded-xl border border-slate-800 shadow-2xl relative">
            <Login onSuccess={handleLoginSuccess} hideRegister={true} />
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;

