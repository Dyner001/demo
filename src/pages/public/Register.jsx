import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, ShieldCheck, Check } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Select } from '../../components/ui/Field.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { homePathForRole } from '../../utils/paths.js';

export function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: classes } = useAsync(() => api.classes.list(), []);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', classId: '' });
  const [agree, setAgree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState({});
  const [loading, setLoading] = useState(false);

  const activeClasses = (classes || []).filter((c) => c.status === 'active');

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldError((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const next = {};
    if (form.name.trim().length < 3) next.name = 'Họ tên cần ít nhất 3 ký tự.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Email chưa đúng định dạng.';
    if (form.password.length < 6) next.password = 'Mật khẩu cần ít nhất 6 ký tự.';
    if (form.password !== form.confirm) next.confirm = 'Mật khẩu nhập lại chưa khớp.';
    if (!agree) next.agree = 'Bạn cần đồng ý với điều khoản sử dụng.';
    setFieldError(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const user = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        classId: form.classId || activeClasses[0]?.id || null,
      });
      toast.success('Tạo tài khoản thành công. Hồ sơ học tập đã sẵn sàng.');
      navigate(homePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Không thể tạo tài khoản.');
      if (err.field) setFieldError({ [err.field]: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      quote={
        <>
          “Học kinh tế hiệu quả nhất khi bạn tự tay thay đổi đường cung, đường cầu và quan sát <em>điều gì xảy ra</em>.”
        </>
      }
      description="Tạo tài khoản sinh viên để lưu tiến độ, làm bài tập và nhận phản hồi từ giảng viên."
    >
      <span className="eyebrow">Bắt đầu miễn phí</span>
      <h1 style={{ marginTop: '0.4rem' }}>Tạo tài khoản sinh viên</h1>
      <p className="auth-card__sub">Chỉ mất một phút. Bạn có thể đổi thông tin trong trang hồ sơ sau đó.</p>

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {error ? (
          <div className="alert alert--danger" role="alert">
            {error}
          </div>
        ) : null}

        <Field label="Họ và tên" error={fieldError.name}>
          <Input
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Nguyễn Văn A"
            autoComplete="name"
          />
        </Field>

        <Field label="Email" hint="Dùng email trường cấp nếu có." error={fieldError.email}>
          <Input
            type="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="ten@econplay.edu.vn"
            autoComplete="email"
          />
        </Field>

        <div className="grid grid-2" style={{ gap: '0.8rem' }}>
          <Field label="Mật khẩu" error={fieldError.password}>
            <div className="input-wrap">
              <Input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                autoComplete="new-password"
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
          <Field label="Nhập lại mật khẩu" error={fieldError.confirm}>
            <Input
              type={showPassword ? 'text' : 'password'}
              value={form.confirm}
              onChange={(e) => update('confirm', e.target.value)}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
            />
          </Field>
        </div>

        <Field label="Lớp học" hint="Chọn lớp bạn đang theo học.">
          <Select value={form.classId} onChange={(e) => update('classId', e.target.value)}>
            <option value="">— Chọn lớp —</option>
            {activeClasses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} · {item.name}
              </option>
            ))}
          </Select>
        </Field>

        <div>
          <label className="check" style={{ fontSize: '0.82rem', alignItems: 'flex-start' }}>
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>
              Tôi đồng ý với <a href="#dieu-khoan" className="link-strong">điều khoản sử dụng</a> và
              chính sách dữ liệu demo của EconPlay.
            </span>
          </label>
          {fieldError.agree ? <div className="field__error">{fieldError.agree}</div> : null}
        </div>

        <Button type="submit" variant="primary" size="lg" block loading={loading} icon={UserPlus}>
          Tạo tài khoản
        </Button>

        <p className="auth-alt" style={{ marginTop: '0.1rem' }}>
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </p>
      </form>

      <ul className="auth-points">
        <li><Check size={14} /> Đồ thị và mô phỏng tương tác đầy đủ</li>
        <li><Check size={14} /> Bài tập tự chấm điểm, xem lời giải từng bước</li>
        <li><Check size={14} /> Phản hồi và nhận xét từ giảng viên</li>
      </ul>

      <p className="small muted" style={{ marginTop: '0.9rem', textAlign: 'center' }}>
        <ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
        Dữ liệu chỉ lưu trong trình duyệt của bạn, không gửi lên máy chủ.
      </p>
    </AuthLayout>
  );
}
