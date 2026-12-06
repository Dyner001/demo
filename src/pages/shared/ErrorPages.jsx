import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Home, ShieldAlert } from 'lucide-react';
import { Logo } from '../../components/layout/Logo.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathForRole } from '../../utils/paths.js';

export function ErrorPage({ code, title, description, icon: Icon, actionLabel, actionTo }) {
  return (
    <main className="error-shell">
      <div className="error-shell__brand">
        <Logo />
      </div>
      <div className="error-page">
        <div className="error-page__inner">
          <div className="error-code" aria-hidden="true">{code}</div>
          {Icon ? <span className="error-badge-icon"><Icon size={20} /></span> : null}
          <h1>{title}</h1>
          <p>{description}</p>
          <div className="error-page__actions">
            <Button variant="primary" to={actionTo} icon={ArrowLeft}>
              {actionLabel || 'Quay lại'}
            </Button>
            <Button variant="ghost" to="/" icon={Home}>
              Trang chủ
            </Button>
          </div>
          <p className="small muted" style={{ marginTop: '0.8rem' }}>
            Mã lỗi {code} · Nếu bạn cho rằng đây là nhầm lẫn, hãy{' '}
            <Link to="/" className="link-strong">liên hệ hỗ trợ</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}

export function Forbidden() {
  const { user } = useAuth();
  const home = user ? homePathForRole(user.role) : '/login';
  return (
    <ErrorPage
      code="403"
      icon={ShieldAlert}
      title="Bạn không có quyền truy cập trang này"
      description={
        user
          ? `Tài khoản ${user.name} đang đăng nhập với vai trò ${
              user.role === 'student' ? 'sinh viên' : user.role === 'teacher' ? 'giảng viên' : 'quản trị viên'
            }. Trang bạn mở chỉ dành cho vai trò khác.`
          : 'Vui lòng đăng nhập bằng tài khoản có quyền phù hợp để tiếp tục.'
      }
      actionLabel={user ? 'Về bảng điều khiển của tôi' : 'Đăng nhập'}
      actionTo={home}
    />
  );
}

export function NotFound() {
  return (
    <ErrorPage
      code="404"
      icon={Compass}
      title="Trang này không tồn tại trên bản đồ"
      description="Đường dẫn có thể đã đổi hoặc bị gõ sai. Hãy quay lại trang chủ hoặc bảng điều khiển để tiếp tục học."
      actionLabel="Về trang chủ"
      actionTo="/"
    />
  );
}
