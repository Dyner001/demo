import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from './Logo.jsx';
import { Button } from '../ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathForRole } from '../../utils/paths.js';

function ScrollToHash() {
  const { hash } = useLocation();
  if (hash) {
    const id = hash.replace('#', '');
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }
  return null;
}

export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <>
      <ScrollToHash />
      <header className={`public-header ${open ? 'public-header--open' : ''}`.trim()}>
        <div className="container public-header__inner">
          <Logo />
          <nav className="public-nav" aria-label="Điều hướng chính">
            <Link to="/#tinh-nang" onClick={() => setOpen(false)}>Tính năng</Link>
            <Link to="/#chuong-trinh" onClick={() => setOpen(false)}>Chương trình</Link>
            <Link to="/preview" onClick={() => setOpen(false)}>Xem thử bài học</Link>
            <Link to="/video" onClick={() => setOpen(false)}>Video Cung – Cầu</Link>
            <Link to="/#vai-tro" onClick={() => setOpen(false)}>Dành cho ai</Link>
          </nav>
          <div className="public-header__actions">
            {user ? (
              <Button variant="primary" size="sm" to={homePathForRole(user.role)}>
                Vào lớp học
              </Button>
            ) : (
              <>
                <Button variant="ghost" to="/login">Đăng nhập</Button>
                <Button variant="primary" to="/register">
                  Bắt đầu học
                </Button>
              </>
            )}
            <button
              type="button"
              className="nav-toggle"
              aria-label={open ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content">
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="container">
          <div className="public-footer__grid">
            <div>
              <Logo />
              <p className="public-footer__desc">
                Nền tảng học Kinh tế vi mô – vĩ mô bằng đồ thị tương tác, mô phỏng chính sách và bài tập
                có lời giải từng bước. Được xây dựng cho sinh viên, giảng viên và quản trị viên.
              </p>
            </div>
            <div>
              <h4>Sản phẩm</h4>
              <ul>
                <li><Link to="/#tinh-nang">Tính năng</Link></li>
                <li><Link to="/preview">Xem thử bài học</Link></li>
                <li><Link to="/register">Tạo tài khoản</Link></li>
              </ul>
            </div>
            <div>
              <h4>Học liệu</h4>
              <ul>
                <li><Link to="/#chuong-trinh">Chương 1 – 4 vi mô</Link></li>
                <li><Link to="/#chuong-trinh">Đo lường thu nhập quốc gia</Link></li>
                <li><Link to="/preview">Đồ thị cung – cầu công khai</Link></li>
                <li><Link to="/video">Video Cung – Cầu 20 giây</Link></li>
              </ul>
            </div>
            <div>
              <h4>Tài khoản</h4>
              <ul>
                <li><Link to="/login">Đăng nhập</Link></li>
                <li><Link to="/forgot-password">Quên mật khẩu</Link></li>
                <li><Link to="/login">Tài khoản demo</Link></li>
              </ul>
            </div>
          </div>
          <div className="public-footer__bottom">
            <span>© 2026 EconPlay · Dự án học tập môn Phát triển ứng dụng web cơ bản.</span>
            <span>Dữ liệu minh họa phục vụ giảng dạy, không phải hệ thống thật.</span>
          </div>
        </div>
      </footer>
      <a className="sr-only" href="#main-content">Về nội dung chính</a>
    </>
  );
}
