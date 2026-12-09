import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  children,
  allowedRoles = ['customer', 'vendor', 'admin'],
  loginPath = '',
}) {
  const { loading, isAuthenticated, role, isSupabaseConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container" style={{ padding: '90px 20px', textAlign: 'center' }}>
        <p style={{ color: 'var(--eze-muted)', fontWeight: 600 }}>Verifying your EZE Events session...</p>
      </div>
    );
  }

  const resolvedLogin =
    loginPath ||
    (allowedRoles.length === 1 && allowedRoles[0] === 'vendor'
      ? '/vendor/login'
      : allowedRoles.length === 1 && allowedRoles[0] === 'admin'
      ? '/admin/login'
      : `/auth?mode=login&next=${encodeURIComponent(location.pathname)}`);

  if (!isSupabaseConfigured) {
    return (
      <div className="container" style={{ padding: '72px 20px', maxWidth: 640 }}>
        <div className="card-panel" style={{ textAlign: 'center' }}>
          <Lock size={38} color="#E11D74" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ margin: '0 0 10px' }}>Supabase Authentication Required</h2>
          <p style={{ color: 'var(--eze-muted)', fontSize: '0.94rem' }}>
            Protected account, vendor, and admin portals require live Supabase authentication.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18 }}>
            <Link to={resolvedLogin} className="btn btn-primary btn-sm">
              Go to Portal Login
            </Link>
            <Link to="/" className="btn btn-secondary btn-sm">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={resolvedLogin} replace />;
  }

  if (!allowedRoles.includes(role)) {
    const homeForRole =
      role === 'admin'
        ? { to: '/admin', label: 'Open Admin Dashboard' }
        : role === 'vendor'
        ? { to: '/vendor', label: 'Open My Vendor Portal' }
        : { to: '/account', label: 'Open My Account' };

    return (
      <div className="container" style={{ padding: '72px 20px', maxWidth: 600 }}>
        <div className="card-panel" style={{ textAlign: 'center' }}>
          <ShieldAlert size={40} color="#DC2626" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ margin: '0 0 10px' }}>Portal Strictly Role-Restricted</h2>
          <p style={{ color: 'var(--eze-muted)', fontSize: '0.94rem' }}>
            You are signed in as <strong>{role}</strong>.{' '}
            {role === 'admin'
              ? 'Admin accounts can only open the Admin Dashboard, not individual vendor dashboards.'
              : role === 'vendor'
              ? 'Vendor partner accounts can only open their own Vendor Portal.'
              : 'This private portal is restricted to authorised staff only.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 20 }}>
            <Link to={homeForRole.to} className="btn btn-primary btn-sm">
              {homeForRole.label}
            </Link>
            <Link to="/" className="btn btn-secondary btn-sm">
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
