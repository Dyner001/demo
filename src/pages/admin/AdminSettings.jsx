import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Database,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Select, Switch } from '../../components/ui/Field.jsx';
import { AsyncState } from '../../components/ui/Feedback.jsx';
import { ConfirmDialog } from '../../components/ui/Modal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { fmtDateTime, statusLabel } from '../../utils/format.js';

const ROLE_COLUMNS = [
  { key: 'guest', label: 'Khách' },
  { key: 'student', label: 'Sinh viên' },
  { key: 'teacher', label: 'Giảng viên' },
  { key: 'admin', label: 'Quản trị' },
];

const PERMISSIONS = [
  { label: 'Xem bài học công khai', guest: true, student: true, teacher: true, admin: true },
  { label: 'Làm bài & xem kết quả', guest: false, student: true, teacher: false, admin: false },
  { label: 'Xây dựng đồ thị, mô phỏng', guest: false, student: false, teacher: true, admin: false },
  { label: 'Chấm bài & phản hồi', guest: false, student: false, teacher: true, admin: false },
  { label: 'Quản lý người dùng, lớp, cấu hình', guest: false, student: false, teacher: false, admin: true },
];

export function AdminSettings() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [config, classes, topics] = await Promise.all([api.config.get(), api.classes.list(), api.topics.list()]);
    return { config, classes, topics };
  }, []);

  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        appName: data.config.appName,
        semester: data.config.semester,
        passingScore: data.config.passingScore,
        maxAttempts: data.config.maxAttempts,
        allowSelfRegister: data.config.allowSelfRegister,
        showSolutionsAfterSubmit: data.config.showSolutionsAfterSubmit,
        defaultClassId: data.config.defaultClassId || '',
      });
    }
  }, [data]);

  const topicStats = useMemo(() => {
    if (!data) return null;
    const topics = data.topics;
    return {
      total: topics.length,
      published: topics.filter((t) => t.status === 'published').length,
      draft: topics.filter((t) => t.status === 'draft').length,
      archived: topics.filter((t) => t.status === 'archived').length,
    };
  }, [data]);

  async function saveConfig(event) {
    event?.preventDefault();
    setFormError('');
    if (!form.appName.trim()) {
      setFormError('Tên ứng dụng không được để trống.');
      return;
    }
    if (!form.semester.trim()) {
      setFormError('Cần nhập học kỳ hiện tại.');
      return;
    }
    const passing = Number(form.passingScore);
    const attempts = Number(form.maxAttempts);
    if (Number.isNaN(passing) || passing < 0 || passing > 10) {
      setFormError('Điểm đạt phải trong khoảng 0 – 10.');
      return;
    }
    if (!Number.isInteger(attempts) || attempts < 1 || attempts > 10) {
      setFormError('Số lần làm tối đa phải là số nguyên từ 1 đến 10.');
      return;
    }
    setSaving(true);
    try {
      await api.config.update(
        { ...form, passingScore: passing, maxAttempts: attempts, defaultClassId: form.defaultClassId || null },
        user.id
      );
      toast.success('Đã lưu cấu hình hệ thống.');
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu cấu hình.');
    } finally {
      setSaving(false);
    }
  }

  async function resetData() {
    setResetting(true);
    try {
      await api.config.resetAll();
      toast.success('Đã khôi phục dữ liệu mẫu ban đầu.');
      setResetOpen(false);
      await reload();
    } catch (err) {
      toast.error(err.message || 'Không thể khôi phục dữ liệu.');
    } finally {
      setResetting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Cấu hình hệ thống"
        sub="Thiết lập thông tin ứng dụng, quy tắc làm bài, dữ liệu mặc định và khôi phục dữ liệu mẫu."
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải cấu hình…">
        {data && form ? (
          <div className="admin-split">
            <form className="stack" style={{ gap: '1.25rem' }} onSubmit={saveConfig}>
              <Card className="card--pad">
                <CardHead title="Thông tin chung" sub="Hiển thị trên toàn bộ giao diện ứng dụng" icon={Settings2} />
                {formError ? <div className="alert alert--danger" style={{ marginBottom: '0.9rem' }}>{formError}</div> : null}
                <div className="stack" style={{ gap: '0.9rem' }}>
                  <div className="grid grid-2" style={{ gap: '0.8rem' }}>
                    <Field label="Tên ứng dụng" required>
                      <Input value={form.appName} onChange={(e) => setForm((f) => ({ ...f, appName: e.target.value }))} />
                    </Field>
                    <Field label="Học kỳ hiện tại" required>
                      <Input value={form.semester} onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))} />
                    </Field>
                  </div>
                  <div className="grid grid-2" style={{ gap: '0.8rem' }}>
                    <Field label="Điểm đạt (thang 10)" hint="Bài dưới mức này được xem là chưa đạt.">
                      <Input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={form.passingScore}
                        onChange={(e) => setForm((f) => ({ ...f, passingScore: e.target.value }))}
                      />
                    </Field>
                    <Field label="Số lần làm bài tối đa" hint="Từ 1 đến 10 lần cho mỗi bài tập.">
                      <Input
                        type="number"
                        min="1"
                        max="10"
                        step="1"
                        value={form.maxAttempts}
                        onChange={(e) => setForm((f) => ({ ...f, maxAttempts: e.target.value }))}
                      />
                    </Field>
                  </div>
                  <Field label="Lớp mặc định" hint="Lớp được chọn sẵn khi sinh viên đăng ký tài khoản mới.">
                    <Select value={form.defaultClassId} onChange={(e) => setForm((f) => ({ ...f, defaultClassId: e.target.value }))}>
                      <option value="">— Không chọn sẵn —</option>
                      {data.classes.filter((item) => item.status === 'active').map((item) => (
                        <option key={item.id} value={item.id}>{item.code} · {item.name}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </Card>

              <Card className="card--pad">
                <CardHead title="Quy tắc học tập" sub="Áp dụng cho toàn bộ sinh viên" icon={BookOpen} />
                <div className="stack" style={{ gap: '1rem' }}>
                  <Switch
                    checked={form.allowSelfRegister}
                    onChange={(value) => setForm((f) => ({ ...f, allowSelfRegister: value }))}
                    label="Cho phép tự đăng ký"
                    description="Sinh viên có thể tạo tài khoản mới từ trang đăng ký. Tắt để chỉ quản trị viên tạo tài khoản."
                  />
                  <Switch
                    checked={form.showSolutionsAfterSubmit}
                    onChange={(value) => setForm((f) => ({ ...f, showSolutionsAfterSubmit: value }))}
                    label="Hiện lời giải sau khi nộp"
                    description="Sinh viên xem được đáp án và hướng dẫn giải ngay sau khi nộp bài."
                  />
                </div>
                <div className="between" style={{ marginTop: '1.25rem' }}>
                  <span className="tiny muted">Cập nhật lần cuối: {fmtDateTime(data.config.updatedAt)}</span>
                  <Button type="submit" variant="primary" icon={Save} loading={saving}>Lưu cấu hình</Button>
                </div>
              </Card>

              <Card className="card--pad">
                <CardHead title="Vùng nguy hiểm" sub="Các thao tác dưới đây không thể hoàn tác" icon={Database} />
                <div className="danger-zone">
                  <div>
                    <p className="strong">Khôi phục dữ liệu mẫu</p>
                    <p className="field__hint">
                      Xóa toàn bộ tài khoản, bài nộp, chủ đề và cấu hình hiện tại, sau đó nạp lại bộ dữ liệu demo ban đầu.
                    </p>
                  </div>
                  <Button variant="danger" icon={RotateCcw} onClick={() => setResetOpen(true)}>Khôi phục dữ liệu</Button>
                </div>
              </Card>
            </form>

            <div className="stack" style={{ gap: '1.25rem' }}>
              <Card className="card--pad">
                <CardHead title="Kho nội dung" sub="Chủ đề ôn tập trên hệ thống" icon={BookOpen} />
                <div className="stack" style={{ gap: '0.55rem' }}>
                  <div className="between">
                    <span className="small muted">Tổng số chủ đề</span>
                    <span className="strong">{topicStats.total}</span>
                  </div>
                  <div className="between">
                    <span className="small muted">Đã phát hành</span>
                    <span className="badge badge--success">{topicStats.published}</span>
                  </div>
                  <div className="between">
                    <span className="small muted">Bản nháp</span>
                    <span className="badge badge--warning">{topicStats.draft}</span>
                  </div>
                  <div className="between">
                    <span className="small muted">Lưu trữ</span>
                    <span className="badge badge--neutral">{topicStats.archived}</span>
                  </div>
                </div>
                <ul className="content-item" style={{ marginTop: '0.9rem' }}>
                  {data.topics.slice(0, 4).map((item) => (
                    <li key={item.id} className="between">
                      <span className="small">{item.code} · {item.title}</span>
                      <span className={`badge ${item.status === 'published' ? 'badge--success' : item.status === 'draft' ? 'badge--warning' : 'badge--neutral'}`}>
                        {statusLabel[item.status] || item.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="card--pad">
                <CardHead title="Ma trận quyền theo vai trò" sub="Mô tả quyền truy cập trong bản demo" icon={ShieldCheck} />
                <div className="role-matrix">
                  <div className="role-matrix__row">
                    <span className="role-matrix__head">Chức năng</span>
                    {ROLE_COLUMNS.map((role) => (
                      <span className="role-matrix__head" key={role.key}>{role.label}</span>
                    ))}
                  </div>
                  {PERMISSIONS.map((permission) => (
                    <div className="role-matrix__row" key={permission.label}>
                      <span>{permission.label}</span>
                      {ROLE_COLUMNS.map((role) => (
                        <span className={permission[role.key] ? 'role-matrix__yes' : 'role-matrix__no'} key={role.key}>
                          {permission[role.key] ? <Check aria-label="Có quyền" /> : <X aria-label="Không có quyền" />}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
                <p className="tiny muted" style={{ marginTop: '0.9rem' }}>
                  Trang sai quyền sẽ tự chuyển hướng về 403. Đăng nhập chỉ mô phỏng ở phía trình duyệt.
                </p>
              </Card>
            </div>
          </div>
        ) : null}
      </AsyncState>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetData}
        busy={resetting}
        danger
        title="Khôi phục dữ liệu mẫu?"
        confirmLabel="Xóa & khôi phục"
        message="Toàn bộ tài khoản tự tạo, bài nộp, kết quả chấm và cấu hình hiện tại sẽ bị xóa. Hệ thống trở về đúng dữ liệu demo ban đầu và tài khoản quản trị đang đăng nhập vẫn được giữ."
      />
    </>
  );
}
