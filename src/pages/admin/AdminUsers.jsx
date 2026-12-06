import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserX,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead, Stat } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Select } from '../../components/ui/Field.jsx';
import { RoleBadge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { Modal, ConfirmDialog } from '../../components/ui/Modal.jsx';
import { UserCell } from '../../components/ui/Avatar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { fmtDate } from '../../utils/format.js';

const EMPTY_USER = {
  name: '',
  email: '',
  role: 'student',
  classId: '',
  phone: '',
  code: '',
  status: 'active',
  password: '123456',
};

export function AdminUsers() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [users, classes] = await Promise.all([api.users.list(), api.classes.list()]);
    return { users, classes };
  }, []);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [classId, setClassId] = useState('all');
  const [status, setStatus] = useState('all');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY_USER);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [working, setWorking] = useState(false);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.users
      .filter((item) => {
        if (role !== 'all' && item.role !== role) return false;
        if (classId !== 'all' && item.classId !== classId) return false;
        if (status !== 'all' && item.status !== status) return false;
        if (search.trim()) {
          const haystack = `${item.name} ${item.email} ${item.code}`.toLowerCase();
          if (!haystack.includes(search.trim().toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [data, search, role, classId, status]);

  function openCreate() {
    setForm({ ...EMPTY_USER, classId: data?.classes.find((c) => c.status === 'active')?.id || '' });
    setFormError('');
    setModal({ mode: 'create' });
  }

  function openEdit(item) {
    setForm({
      name: item.name,
      email: item.email,
      role: item.role,
      classId: item.classId || '',
      phone: item.phone || '',
      code: item.code || '',
      status: item.status,
      password: '',
    });
    setFormError('');
    setModal({ mode: 'edit', user: item });
  }

  async function saveUser(event) {
    event?.preventDefault();
    setFormError('');
    if (form.name.trim().length < 3) {
      setFormError('Họ tên cần ít nhất 3 ký tự.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Email chưa đúng định dạng.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        role: form.role,
        classId: form.role === 'admin' ? null : form.classId || null,
        phone: form.phone,
        code: form.code || undefined,
        status: form.status,
      };
      if (form.password) payload.password = form.password;
      if (modal.mode === 'create') {
        await api.users.create(payload, user.id);
        toast.success('Đã tạo tài khoản mới.');
      } else {
        await api.users.update(modal.user.id, payload, user.id);
        toast.success('Đã cập nhật tài khoản.');
      }
      setModal(null);
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu tài khoản.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    if (item.id === user.id) return;
    const nextStatus = item.status === 'disabled' ? 'active' : 'disabled';
    setWorking(true);
    try {
      await api.users.update(item.id, { status: nextStatus }, user.id);
      toast.success(nextStatus === 'disabled' ? 'Đã tạm khóa tài khoản.' : 'Đã mở lại tài khoản.');
      setConfirmTarget(null);
      await reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function removeUser() {
    if (!confirmTarget || confirmTarget.type !== 'delete') return;
    setWorking(true);
    try {
      await api.users.remove(confirmTarget.user.id, user.id);
      toast.success('Đã xóa tài khoản và dữ liệu bài nộp liên quan.');
      setConfirmTarget(null);
      await reload();
    } catch (err) {
      toast.error(err.message);
      setConfirmTarget(null);
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý tài khoản"
        sub="Tìm kiếm, tạo mới, phân vai trò, xếp lớp và tạm khóa tài khoản khi cần."
        actions={<Button variant="primary" icon={UserPlus} onClick={openCreate}>Thêm tài khoản</Button>}
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải danh sách tài khoản…">
        {data ? (
          <div className="stack" style={{ gap: '1.25rem' }}>
            <div className="stat-grid">
              <Stat label="Tổng tài khoản" value={data.users.length} meta={`${data.users.filter((u) => u.status === 'active').length} đang hoạt động`} icon={UserPlus} />
              <Stat label="Sinh viên" value={data.users.filter((u) => u.role === 'student').length} meta="Trên toàn hệ thống" icon={ShieldCheck} iconTone="blue" />
              <Stat label="Giảng viên" value={data.users.filter((u) => u.role === 'teacher').length} meta="Được phân công lớp" icon={ShieldCheck} iconTone="gold" />
              <Stat label="Đang tạm khóa" value={data.users.filter((u) => u.status === 'disabled').length} meta="Không thể đăng nhập" icon={LockKeyhole} />
            </div>

            <Card className="card--pad">
              <div className="toolbar">
                <div className="search-field">
                  <Search size={16} />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tên, email, mã…" aria-label="Tìm tài khoản" />
                </div>
                <Select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Lọc vai trò">
                  <option value="all">Mọi vai trò</option>
                  <option value="student">Sinh viên</option>
                  <option value="teacher">Giảng viên</option>
                  <option value="admin">Quản trị viên</option>
                </Select>
                <Select value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Lọc lớp">
                  <option value="all">Mọi lớp</option>
                  {data.classes.map((item) => (
                    <option key={item.id} value={item.id}>{item.code}</option>
                  ))}
                </Select>
                <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái">
                  <option value="all">Mọi trạng thái</option>
                  <option value="active">Hoạt động</option>
                  <option value="disabled">Tạm khóa</option>
                </Select>
                <span className="toolbar__count">{rows.length} tài khoản</span>
              </div>

              {rows.length ? (
                <div className="table-wrap" style={{ marginTop: '1rem' }}>
                  <table className="table">
                    <caption className="sr-only">Danh sách tài khoản hệ thống</caption>
                    <thead>
                      <tr>
                        <th scope="col">Người dùng</th>
                        <th scope="col">Vai trò</th>
                        <th scope="col">Lớp</th>
                        <th scope="col">Trạng thái</th>
                        <th scope="col">Đăng nhập gần nhất</th>
                        <th scope="col">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((item) => {
                        const itemClass = data.classes.find((c) => c.id === item.classId);
                        const isSelf = item.id === user.id;
                        return (
                          <tr key={item.id}>
                            <td>
                              <UserCell name={item.name} sub={`${item.code} · ${item.email}`} color={item.color} />
                            </td>
                            <td><RoleBadge role={item.role} /></td>
                            <td className="small">{itemClass ? itemClass.code : item.role === 'student' ? 'Chưa xếp lớp' : '—'}</td>
                            <td><StatusBadge status={item.status} /></td>
                            <td className="small">{item.lastLoginAt ? fmtDate(item.lastLoginAt) : 'Chưa đăng nhập'}</td>
                            <td>
                              <div className="cluster" style={{ gap: '0.2rem' }}>
                                <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(item)} aria-label={`Sửa ${item.name}`} />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  icon={item.status === 'disabled' ? CheckCircle2 : UserX}
                                  disabled={isSelf}
                                  onClick={() => setConfirmTarget({ type: 'status', user: item })}
                                  aria-label={item.status === 'disabled' ? 'Mở khóa' : 'Tạm khóa'}
                                />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  icon={Trash2}
                                  disabled={isSelf}
                                  onClick={() => setConfirmTarget({ type: 'delete', user: item })}
                                  aria-label={`Xóa ${item.name}`}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={UserPlus}
                  title="Không tìm thấy tài khoản"
                  text="Thử xóa bộ lọc hoặc thêm tài khoản mới."
                  action={<Button size="sm" variant="soft" onClick={openCreate}>Thêm tài khoản</Button>}
                />
              )}
            </Card>
          </div>
        ) : null}
      </AsyncState>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Sửa tài khoản' : 'Thêm tài khoản'}
        sub="Tài khoản demo có mật khẩu mặc định 123456 nếu để trống."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(null)}>Hủy</Button>
            <Button variant="primary" icon={CheckCircle2} loading={saving} onClick={saveUser}>Lưu tài khoản</Button>
          </>
        }
      >
        <form onSubmit={saveUser} className="stack" style={{ gap: '0.9rem' }}>
          {formError ? <div className="alert alert--danger">{formError}</div> : null}
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Họ và tên" required>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nguyễn Văn A" />
            </Field>
            <Field label="Mã người dùng" hint="Để trống để tự sinh.">
              <Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="SV009" />
            </Field>
          </div>
          <Field label="Email" required>
            <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="ten@econplay.edu.vn" />
          </Field>
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Vai trò">
              <Select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                <option value="student">Sinh viên</option>
                <option value="teacher">Giảng viên</option>
                <option value="admin">Quản trị viên</option>
              </Select>
            </Field>
            <Field label="Lớp">
              <Select value={form.classId} onChange={(e) => setForm((f) => ({ ...f, classId: e.target.value }))} disabled={form.role === 'admin'}>
                <option value="">{form.role === 'admin' ? 'Không áp dụng' : '— Chưa xếp lớp —'}</option>
                {data?.classes.filter((c) => c.status === 'active').map((item) => (
                  <option key={item.id} value={item.id}>{item.code} · {item.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Số điện thoại">
              <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="09xx xxx xxx" />
            </Field>
            <Field label="Trạng thái">
              <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="active">Hoạt động</option>
                <option value="disabled">Tạm khóa</option>
              </Select>
            </Field>
          </div>
          <Field
            label={modal?.mode === 'edit' ? 'Đặt lại mật khẩu' : 'Mật khẩu'}
            hint={modal?.mode === 'edit' ? 'Để trống nếu không đổi mật khẩu.' : 'Mặc định 123456 nếu để trống.'}
          >
            <Input type="text" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="Mật khẩu demo" />
          </Field>
          <p className="tiny muted">
            <ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Ứng dụng chỉ lưu mật khẩu dạng văn bản trong LocalStorage của trình duyệt, phục vụ mục đích học tập.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={confirmTarget?.type === 'delete' ? removeUser : () => toggleStatus(confirmTarget.user)}
        busy={working}
        danger={confirmTarget?.type === 'delete' || confirmTarget?.user?.status !== 'disabled'}
        title={
          confirmTarget?.type === 'delete'
            ? 'Xóa tài khoản?'
            : confirmTarget?.user?.status === 'disabled'
              ? 'Mở lại tài khoản?'
              : 'Tạm khóa tài khoản?'
        }
        confirmLabel={confirmTarget?.type === 'delete' ? 'Xóa vĩnh viễn' : confirmTarget?.user?.status === 'disabled' ? 'Mở khóa' : 'Tạm khóa'}
        message={
          confirmTarget?.type === 'delete'
            ? `Tài khoản ${confirmTarget?.user?.name || ''} cùng toàn bộ bài nộp và tiến độ học tập sẽ bị xóa vĩnh viễn.`
            : confirmTarget?.user?.status === 'disabled'
              ? `${confirmTarget?.user?.name || ''} sẽ có thể đăng nhập và tiếp tục học tập.`
              : `${confirmTarget?.user?.name || ''} sẽ bị đăng xuất và không thể đăng nhập cho đến khi mở lại.`
        }
      />
    </>
  );
}
