import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import { authApi } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';

export function ForgotPassword() {
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function requestReset(event) {
    event.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Vui lòng nhập email hợp lệ.');
      return;
    }
    setLoading(true);
    try {
      const result = await authApi.requestDemoReset(email);
      setName(result.name);
      setStep(2);
      toast.info('Đã gửi mã xác nhận (mô phỏng). Xem mã demo bên dưới.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function confirmReset(event) {
    event.preventDefault();
    setError('');
    if (code.trim().length < 4) {
      setError('Vui lòng nhập mã xác nhận.');
      return;
    }
    setLoading(true);
    try {
      await authApi.confirmDemoReset(email, code);
      setStep(3);
      toast.success('Đặt lại mật khẩu thành công.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      quote={
        <>
          “Mỗi lần quên mật khẩu là một lần nhắc rằng: hãy lưu <em>tiến độ học tập</em> ở nơi bạn không quên.”
        </>
      }
      description="Luồng khôi phục mật khẩu dưới đây là mô phỏng phía frontend, dùng mã demo công khai."
    >
      <span className="eyebrow">Khôi phục tài khoản</span>
      <h1 style={{ marginTop: '0.4rem' }}>Quên mật khẩu</h1>
      <p className="auth-card__sub">
        {step === 1 && 'Nhập email đã đăng ký để nhận mã xác nhận.'}
        {step === 2 && `Nhập mã xác nhận đã gửi tới ${email}.`}
        {step === 3 && 'Mật khẩu của bạn đã được đặt lại. Hãy đăng nhập lại.'}
      </p>

      <div className="stepper" aria-label={`Bước ${step} trên 3`}>
        {[1, 2, 3].map((n) => (
          <div key={n} className={`stepper__step ${step >= n ? 'is-done' : ''} ${step === n ? 'is-current' : ''}`}>
            <span>{step > n ? <CheckCircle2 size={14} /> : n}</span>
            <em>{n === 1 ? 'Email' : n === 2 ? 'Xác nhận' : 'Hoàn tất'}</em>
          </div>
        ))}
      </div>

      {error ? (
        <div className="alert alert--danger" role="alert" style={{ marginTop: '1rem' }}>
          {error}
        </div>
      ) : null}

      {step === 1 ? (
        <form onSubmit={requestReset} className="auth-form" noValidate>
          <Field label="Email tài khoản">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@econplay.edu.vn"
              autoComplete="email"
              autoFocus
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" block loading={loading} icon={Mail}>
            Gửi mã xác nhận
          </Button>
          <p className="small muted">
            Bản demo không gửi email thật. Bạn sẽ thấy mã xác nhận ngay ở bước tiếp theo.
          </p>
        </form>
      ) : null}

      {step === 2 ? (
        <form onSubmit={confirmReset} className="auth-form" noValidate>
          <div className="alert alert--info">
            <KeyRound size={17} />
            <span>
              Mã xác nhận demo: <b>ECON-2468</b>{name ? ` · ${name}` : ''}
            </span>
          </div>
          <Field label="Mã xác nhận">
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ECON-2468"
              autoComplete="one-time-code"
              autoFocus
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" block loading={loading}>
            Xác nhận đặt lại
          </Button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setStep(1); setError(''); }}>
            Dùng email khác
          </button>
        </form>
      ) : null}

      {step === 3 ? (
        <div className="auth-form">
          <div className="reset-success">
            <span className="reset-success__icon"><CheckCircle2 size={24} /></span>
            <div>
              <strong>Đã đặt lại mật khẩu</strong>
              <p>
                Tài khoản <b>{email}</b> đã dùng mật khẩu demo mới:{' '}
                <span className="code-pill">123456</span>
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="lg"
            block
            icon={Mail}
            onClick={() => navigate('/login', { state: { email } })}
          >
            Đăng nhập với mật khẩu mới
          </Button>
          <p className="small muted">
            <ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Trong sản phẩm thật, mật khẩu sẽ do người dùng tự đặt và được gửi qua email bảo mật.
          </p>
        </div>
      ) : null}
    </AuthLayout>
  );
}
