import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from './Logo.jsx';

export function AuthLayout({ children, quote, description, asideFooter }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside" aria-hidden="true">
        <Logo to="/" />
        <div className="auth-aside__body">
          <span className="eyebrow">Kinh tế vi mô · vĩ mô</span>
          <p className="auth-aside__quote">
            {quote || (
              <>
                Hiểu <em>cung – cầu</em> không phải để thuộc lòng, mà để nhìn thấy cách thị trường vận hành.
              </>
            )}
          </p>
          <p className="auth-aside__text">
            {description ||
              'EconPlay đưa đồ thị, chính sách và bài tập vào cùng một màn hình — để mỗi thay đổi tham số đều kéo theo một bài học.'}
          </p>
          <div className="auth-aside__art">
            <svg viewBox="0 0 400 220" fill="none" role="presentation">
              <rect x="34" y="18" width="332" height="184" rx="16" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.12)" />
              <path d="M70 160H336M70 160V44" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M78 56C120 56 150 156 326 156" stroke="#e9c987" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M78 152C130 152 170 62 326 62" stroke="#7fd1b5" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="196" y1="108" x2="196" y2="160" stroke="rgba(255,255,255,0.3)" strokeDasharray="3 4" />
              <line x1="70" y1="108" x2="196" y2="108" stroke="rgba(255,255,255,0.3)" strokeDasharray="3 4" />
              <circle cx="196" cy="108" r="6" fill="#fff" stroke="#d69a2d" strokeWidth="3" />
              <rect x="208" y="84" width="92" height="24" rx="6" fill="rgba(255,255,255,0.1)" />
              <text x="218" y="100" fill="rgba(255,255,255,0.8)" fontSize="11" fontFamily="sans-serif">
                P* = 20 · Q* = 80
              </text>
            </svg>
          </div>
        </div>
        <div className="auth-aside__foot">
          <span>{asideFooter || 'Học kỳ 1 · 2026–2027'}</span>
          <span>Dữ liệu demo, không dùng thông tin thật</span>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <Link to="/" className="auth-card__back">
            <ArrowLeft size={15} aria-hidden="true" /> Về trang chủ EconPlay
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
