import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Check, KeyRound, Mail, Save, ShieldCheck, UserRound } from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { RoleBadge } from '../../components/ui/Badge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { fmtDate } from '../../utils/format.js';

const COLORS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];

export function Profile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const { data: classes } = useAsync(() => api.classes.list(), []);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', color: user?.color || 'c1' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setForm({ name: user.name, phone: user.phone || '', color: user.color || 'c1' });
  }, [user]);

  const myClass = (classes || []).find((c) => c.id === user?.classId);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success('Đã cập nhật hồ sơ cá nhân.');
    } catch (err) {
      setError(err.message || 'Không thể lưu hồ sơ.');
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <>
      <PageHeader
        eyebrow="Tài khoản"
        title="Hồ sơ cá nhân"
        sub="Thông tin này hiển thị với giảng viên trong lớp học và trên bảng điểm."
        actions={
          <Button variant="soft" to="/settings" icon={ShieldCheck}>
            Cài đặt & quyền riêng tư
          </Button>
        }
      />

      <div className="profile-grid">
        <Card className="card--pad profile-card">
          <div className="profile-card__avatar">
            <Avatar name={form.name || user.name} color={form.color} size="xl" />
            <span className="profile-card__camera"><Camera size={14} /></span>
          </div>
          <h2 className="profile-card__name">{user.name}</h2>
          <p className="small muted">{user.email}</p>
          <div style={{ marginTop: '0.5rem' }}><RoleBadge role={user.role} /></div>

          <div className="profile-card__meta">
            <div><span>Mã người dùng</span><strong>{user.code}</strong></div>
            <div><span>Lớp học</span><strong>{myClass ? myClass.code : '—'}</strong></div>
            <div><span>Tham gia</span><strong>{fmtDate(user.createdAt)}</strong></div>
            <div><span>Đăng nhập gần nhất</span><strong>{fmtDate(user.lastLoginAt)}</strong></div>
          </div>

          <div className="avatar-picker">
            <span className="small muted">Màu đại diện</span>
            <div className="cluster" style={{ gap: '0.4rem' }}>
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`avatar-swatch avatar--${color} ${form.color === color ? 'is-selected' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, color }))}
                  aria-label={`Chọn màu đại diện ${color}`}
                  aria-pressed={form.color === color}
                >
                  {form.color === color ? <Check size={13} /> : null}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <div className="stack" style={{ gap: '1rem' }}>
          <Card className="card--pad">
            <CardHead
              title="Thông tin liên hệ"
              sub="Email đăng nhập không thể đổi trong bản demo. Liên hệ quản trị viên nếu cần."
            />
            <form onSubmit={handleSubmit} className="stack" style={{ gap: '1rem', marginTop: '1rem' }}>
              {error ? <div className="alert alert--danger" role="alert">{error}</div> : null}
              <div className="grid grid-2" style={{ gap: '1rem' }}>
                <Field label="Họ và tên" required>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    autoComplete="name"
                  />
                </Field>
                <Field label="Số điện thoại" hint="Không bắt buộc">
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="09xx xxx xxx"
                    autoComplete="tel"
                  />
                </Field>
              </div>
              <Field label="Email" hint="Email dùng để đăng nhập">
                <div className="input-with-icon">
                  <Mail size={16} />
                  <Input value={user.email} readOnly />
                </div>
              </Field>
              <Field label="Vai trò">
                <Input value={user.role === 'student' ? 'Sinh viên' : user.role === 'teacher' ? 'Giảng viên' : 'Quản trị viên'} readOnly />
              </Field>
              <div className="cluster" style={{ justifyContent: 'flex-end' }}>
                <Button type="submit" variant="primary" icon={Save} loading={saving}>
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </Card>

          <Card className="card--pad">
            <CardHead title="Bảo mật tài khoản" sub="Bản demo dùng mật khẩu chung cho mọi tài khoản mẫu." />
            <div className="security-row">
              <span className="security-row__icon"><KeyRound size={18} /></span>
              <div>
                <strong>Mật khẩu đăng nhập</strong>
                <p className="small muted">Mật khẩu hiện tại là <code>123456</code>. Bạn có thể đặt lại qua luồng quên mật khẩu.</p>
              </div>
              <Button variant="ghost" size="sm" to="/forgot-password">Đặt lại</Button>
            </div>
            <div className="security-row">
              <span className="security-row__icon"><UserRound size={18} /></span>
              <div>
                <strong>Phiên đăng nhập</strong>
                <p className="small muted">Chỉ một phiên demo trên trình duyệt này, không đồng bộ thiết bị khác.</p>
              </div>
              <Link to="/settings" className="small link-strong">Quản lý</Link>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
