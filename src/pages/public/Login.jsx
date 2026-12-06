import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, ShieldCheck, UserRound, GraduationCap, Shield } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { homePathForRole } from '../../utils/paths.js';

const DEMO_ACCOUNTS = [
  { role: 'Sinh viên', email: 'sv01@econplay.edu.vn', icon: UserRound, tone: 'student' },
  { role: 'Giảng viên', email: 'gv01@econplay.edu.vn', icon: GraduationCap, tone: 'teacher' },
  { role: 'Quản trị viên', email: 'admin@econplay.edu.vn', icon: Shield, tone: 'admin' },
];

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Vui lòng nhập email và mật khẩu.');
      return;
    }
    setLoading(true);
    try {
      const user = await login(email, password);
      const target = from && typeof from === 'string' ? from : homePathForRole(user.role);
      toast.success(`Chào mừng trở lại, ${user.name}.`);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  }

  function useDemo(account) {
    setEmail(account.email);
    setPassword('123456');
    setError('');
  }

  return (
    <AuthLayout
      quote={
        <>
          “Cung cầu không chỉ là hai đường cong — đó là cách <em>thị trường</em> kể câu chuyện của nó.”
        </>
      }
      description="Đăng nhập để tiếp tục bài học với đồ thị tương tác, mô phỏng chính sách và bài tập có phản hồi."
    >
      <span className="eyebrow">Chào mừng trở lại</span>
      <h1 style={{ marginTop: '0.4rem' }}>Đăng nhập EconPlay</h1>
      <p className="auth-card__sub">Dùng tài khoản demo bên dưới, mật khẩu chung là 123456.</p>

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {error ? (
          <div className="alert alert--danger" role="alert">
            {error}
          </div>
        ) : null}

        <Field label="Email">
          <Input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="ten@econplay.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>

        <Field label="Mật khẩu">
          <div className="input-wrap">
            <Input
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ paddingRight: '2.6rem' }}
            />
            <button
              type="button"
              className="input-eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </Field>

        <div className="auth-meta">
          <label className="check" style={{ fontSize: '0.82rem' }}>
            <input type="checkbox" defaultChecked />
            Ghi nhớ đăng nhập
          </label>
          <Link to="/forgot-password" className="link-strong">
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" block loading={loading} icon={LogIn}>
          Đăng nhập
        </Button>

        <p className="auth-alt" style={{ marginTop: '0.2rem' }}>
          Chưa có tài khoản? <Link to="/register">Đăng ký sinh viên</Link>
        </p>
      </form>

      <div className="demo-box">
        <div className="demo-box__title">
          <ShieldCheck size={13} /> Tài khoản demo — nhấn để điền nhanh
        </div>
        <div className="demo-box__grid">
          {DEMO_ACCOUNTS.map((account) => {
            const Icon = account.icon;
            return (
              <button key={account.email} type="button" className="demo-account" onClick={() => useDemo(account)}>
                <span className={`demo-account__icon role-icon role-icon--${account.tone}`}>
                  <Icon size={15} />
                </span>
                <span className="demo-account__role">{account.role}</span>
                <span className="demo-account__mail">{account.email}</span>
              </button>
            );
          })}
        </div>
        <p className="small muted" style={{ marginTop: '0.6rem' }}>
          Đăng nhập mô phỏng phía client, không dùng thông tin thật.
        </p>
      </div>
    </AuthLayout>
  );
}
