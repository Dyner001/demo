import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo } from './layout/Logo.jsx';

export function FullPageLoader() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'var(--bg)',
      }}
    >
      <div style={{ display: 'grid', justifyItems: 'center', gap: '1rem' }}>
        <Logo to="/" role="Đang tải" />
        <div className="loading-block" role="status" style={{ padding: '1rem' }}>
          <span className="spinner spinner--lg" aria-hidden="true" />
          <span>Đang kiểm tra phiên đăng nhập…</span>
        </div>
      </div>
    </div>
  );
}

export function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }
  return <Outlet />;
}
