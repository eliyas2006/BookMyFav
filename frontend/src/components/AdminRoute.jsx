import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/authContextValue';

export default function AdminRoute({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b14] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0d1322] px-5 py-3.5 text-sm text-slate-300">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
          <span>Verifying administrator access...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b14] px-4 py-16 text-center">
        <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-[#0d1322] p-8 shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Your account does not have administrator privileges to access the Book My Fav Admin
            Portal.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-600/20"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Customer Site</span>
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
