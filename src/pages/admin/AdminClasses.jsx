import { useMemo, useState } from 'react';
import {
  Archive,
  Building2,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead, Stat } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Select } from '../../components/ui/Field.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { Modal, ConfirmDialog } from '../../components/ui/Modal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { fmtDate } from '../../utils/format.js';

const EMPTY_CLASS = {
  code: '',
  name: '',
  semester: '',
  teacherId: '',
  schedule: '',
  room: '',
  status: 'active',
};

export function AdminClasses() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [classes, users, config] = await Promise.all([api.classes.list(), api.users.list(), api.config.get()]);
    return { classes, users, config };
  }, []);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY_CLASS);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [working, setWorking] = useState(false);

  const teachers = useMemo(
    () => (data ? data.users.filter((item) => item.role === 'teacher' && item.status === 'active') : []),
    [data]
  );

  const rows = useMemo(() => {
    if (!data) return [];
    return data.classes
      .map((item) => {
        const teacher = data.users.find((u) => u.id === item.teacherId);
        const students = data.users.filter((u) => u.role === 'student' && u.classId === item.id);
        return { ...item, teacherName: teacher ? teacher.name : 'Chưa phân công', studentCount: students.length };
      })
      .filter((item) => {
        if (status !== 'all' && item.status !== status) return false;
        if (search.trim()) {
          const haystack = `${item.code} ${item.name} ${item.teacherName}`.toLowerCase();
          if (!haystack.includes(search.trim().toLowerCase())) return false;
        }
        return true;
      });
  }, [data, search, status]);

  function openCreate() {
    setForm({ ...EMPTY_CLASS, semester: data?.config.semester || '' });
    setFormError('');
    setModal({ mode: 'create' });
  }

  function openEdit(item) {
    setForm({
      code: item.code,
      name: item.name,
      semester: item.semester,
      teacherId: item.teacherId || '',
      schedule: item.schedule || '',
      room: item.room || '',
      status: item.status,
    });
    setFormError('');
    setModal({ mode: 'edit', classItem: item });
  }

  async function saveClass(event) {
    event?.preventDefault();
    setFormError('');
    if (!form.code.trim() || !form.name.trim()) {
      setFormError('Cần nhập mã lớp và tên lớp.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        teacherId: form.teacherId || null,
        status: form.status,
      };
      if (modal.mode === 'create') {
        await api.classes.create(payload, user.id);
        toast.success('Đã tạo lớp học mới.');
      } else {
        await api.classes.update(modal.classItem.id, payload, user.id);
        toast.success('Đã cập nhật lớp học.');
      }
      setModal(null);
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu lớp học.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(item) {
    setWorking(true);
    try {
      const nextStatus = item.status === 'archived' ? 'active' : 'archived';
      await api.classes.update(item.id, { status: nextStatus }, user.id);
      toast.success(nextStatus === 'archived' ? 'Đã lưu trữ lớp học.' : 'Đã mở lại lớp học.');
      setConfirmTarget(null);
      await reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function removeClass() {
    if (!confirmTarget || confirmTarget.type !== 'delete') return;
    setWorking(true);
    try {
      await api.classes.remove(confirmTarget.classItem.id, user.id);
      toast.success('Đã xóa lớp học.');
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
        title="Quản lý lớp học"
        sub="Tạo lớp, phân công giảng viên, theo dõi sĩ số và lưu trữ lớp khi kết thúc học kỳ."
        actions={<Button variant="primary" icon={Plus} onClick={openCreate}>Tạo lớp học</Button>}
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải danh sách lớp…">
        {data ? (
          <div className="stack" style={{ gap: '1.25rem' }}>
            <div className="stat-grid">
              <Stat label="Tổng số lớp" value={data.classes.length} meta={`${data.classes.filter((c) => c.status === 'active').length} lớp đang mở`} icon={Building2} />
              <Stat label="Tổng sinh viên" value={data.users.filter((u) => u.role === 'student').length} meta="Đã có tài khoản" icon={Users} iconTone="blue" />
              <Stat label="Giảng viên" value={teachers.length} meta="Đang hoạt động" icon={GraduationCap} iconTone="gold" />
              <Stat label="Lớp lưu trữ" value={data.classes.filter((c) => c.status === 'archived').length} meta="Không nhận bài mới" icon={Archive} />
            </div>

            <Card className="card--pad">
              <div className="toolbar">
                <div className="search-field">
                  <Search size={16} />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã lớp, tên lớp, giảng viên…" aria-label="Tìm lớp học" />
                </div>
                <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái lớp">
                  <option value="all">Mọi trạng thái</option>
                  <option value="active">Đang mở</option>
                  <option value="archived">Lưu trữ</option>
                </Select>
                <span className="toolbar__count">{rows.length} lớp</span>
              </div>

              {rows.length ? (
                <div className="grid grid-3" style={{ marginTop: '1rem' }}>
                  {rows.map((item) => (
                    <article className="card class-card" key={item.id}>
                      <div className="between" style={{ alignItems: 'flex-start' }}>
                        <div>
                          <span className={`badge ${item.status === 'active' ? 'badge--success' : 'badge--neutral'}`}>
                            {item.status === 'active' ? 'Đang mở' : 'Lưu trữ'}
                          </span>
                          <h3 className="class-card__code">{item.code}</h3>
                          <p className="class-card__name">{item.name}</p>
                        </div>
                        <div className="cluster" style={{ gap: '0.2rem' }}>
                          <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(item)} aria-label={`Sửa lớp ${item.code}`} />
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={Archive}
                            onClick={() => setConfirmTarget({ type: 'archive', classItem: item })}
                            aria-label={item.status === 'archived' ? 'Mở lại lớp' : 'Lưu trữ lớp'}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={Trash2}
                            onClick={() => setConfirmTarget({ type: 'delete', classItem: item })}
                            aria-label={`Xóa lớp ${item.code}`}
                          />
                        </div>
                      </div>
                      <ul className="class-card__meta">
                        <li><GraduationCap size={14} aria-hidden="true" /> {item.teacherName}</li>
                        <li><Users size={14} aria-hidden="true" /> {item.studentCount} sinh viên</li>
                        <li><CalendarDays size={14} aria-hidden="true" /> {item.schedule || 'Chưa xếp lịch'}{item.room ? ` · ${item.room}` : ''}</li>
                      </ul>
                      <div className="between" style={{ marginTop: '0.75rem' }}>
                        <span className="tiny muted">Tạo ngày {fmtDate(item.createdAt)}</span>
                        <span className="tiny muted">{item.semester}</span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Building2}
                  title="Không tìm thấy lớp học"
                  text="Thử đổi bộ lọc hoặc tạo lớp mới cho học kỳ này."
                  action={<Button size="sm" variant="soft" icon={Plus} onClick={openCreate}>Tạo lớp học</Button>}
                />
              )}
            </Card>
          </div>
        ) : null}
      </AsyncState>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Sửa lớp học' : 'Tạo lớp học'}
        sub="Phân công giảng viên có thể thay đổi bất cứ lúc nào."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(null)}>Hủy</Button>
            <Button variant="primary" icon={CheckCircle2} loading={saving} onClick={saveClass}>Lưu lớp học</Button>
          </>
        }
      >
        <form onSubmit={saveClass} className="stack" style={{ gap: '0.9rem' }}>
          {formError ? <div className="alert alert--danger">{formError}</div> : null}
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Mã lớp" required>
              <Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="KTVM-04" />
            </Field>
            <Field label="Học kỳ">
              <Input value={form.semester} onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))} placeholder="Học kỳ 1 · 2026–2027" />
            </Field>
          </div>
          <Field label="Tên lớp" required>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Kinh tế vi mô – Lớp 04" />
          </Field>
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Giảng viên phụ trách">
              <Select value={form.teacherId} onChange={(e) => setForm((f) => ({ ...f, teacherId: e.target.value }))}>
                <option value="">— Chưa phân công —</option>
                {teachers.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Trạng thái">
              <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="active">Đang mở</option>
                <option value="archived">Lưu trữ</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Lịch học">
              <Input value={form.schedule} onChange={(e) => setForm((f) => ({ ...f, schedule: e.target.value }))} placeholder="Thứ 3, tiết 1–3" />
            </Field>
            <Field label="Phòng học">
              <Input value={form.room} onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))} placeholder="P.603" />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={confirmTarget?.type === 'delete' ? removeClass : () => toggleArchive(confirmTarget.classItem)}
        busy={working}
        danger={confirmTarget?.type === 'delete' || confirmTarget?.classItem?.status === 'active'}
        title={
          confirmTarget?.type === 'delete'
            ? 'Xóa lớp học?'
            : confirmTarget?.classItem?.status === 'archived'
              ? 'Mở lại lớp học?'
              : 'Lưu trữ lớp học?'
        }
        confirmLabel={
          confirmTarget?.type === 'delete'
            ? 'Xóa vĩnh viễn'
            : confirmTarget?.classItem?.status === 'archived'
              ? 'Mở lại'
              : 'Lưu trữ'
        }
        message={
          confirmTarget?.type === 'delete'
            ? `Lớp ${confirmTarget?.classItem?.code || ''} sẽ bị xóa vĩnh viễn. Chỉ xóa được khi lớp không còn sinh viên.`
            : confirmTarget?.classItem?.status === 'archived'
              ? `Lớp ${confirmTarget?.classItem?.code || ''} sẽ nhận lại sinh viên và bài tập mới.`
              : `Lớp ${confirmTarget?.classItem?.code || ''} sẽ chuyển sang trạng thái lưu trữ. Sinh viên vẫn xem được kết quả cũ.`
        }
      />
    </>
  );
}
