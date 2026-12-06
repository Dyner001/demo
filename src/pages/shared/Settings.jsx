import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Database, LogOut, RotateCcw, Save, ShieldCheck, Smartphone } from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Switch } from '../../components/ui/Field.jsx';
import { ConfirmDialog } from '../../components/ui/Modal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { roleLabel } from '../../utils/format.js';

export function Settings() {
  const { user, updateProfile, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [settings, setSettings] = useState({
    gradeNotif: true,
    weeklyDigest: false,
    emailNotif: false,
    ...(user?.settings || {}),
  });
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function saveNotifications() {
    setSaving(true);
    try {
      await updateProfile({ settings });
      toast.success('Đã lưu tùy chọn thông báo.');
    } catch (err) {
      toast.error(err.message || 'Không thể lưu tùy chọn.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      await api.config.resetAll();
      logout();
      toast.success('Dữ liệu mẫu đã được khôi phục. Vui lòng đăng nhập lại.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Không thể đặt lại dữ liệu.');
    } finally {
      setResetting(false);
      setResetOpen(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
    toast.info('Bạn đã đăng xuất.');
  }

  if (!user) return null;

  return (
    <>
      <PageHeader
        eyebrow="Tài khoản"
        title="Cài đặt"
        sub="Quản lý thông báo, phiên đăng nhập và dữ liệu demo trên trình duyệt này."
      />

      <div className="settings-grid">
        <div className="stack" style={{ gap: '1rem' }}>
          <Card className="card--pad">
            <CardHead
              title="Thông báo"
              sub="Chọn loại cập nhật bạn muốn nhận trong ứng dụng."
              icon={Bell}
            />
            <div className="settings-list">
              <Switch
                checked={settings.gradeNotif}
                onChange={(value) => setSettings((s) => ({ ...s, gradeNotif: value }))}
                label="Khi bài tập được chấm"
                description="Hiển thị thông báo ở chuông góc phải sau khi giáo viên chấm điểm."
              />
              <Switch
                checked={settings.weeklyDigest}
                onChange={(value) => setSettings((s) => ({ ...s, weeklyDigest: value }))}
                label="Tổng kết tiến độ hằng tuần"
                description="Một bản tóm tắt mức độ nắm bài và thời gian học mỗi tuần."
              />
              <Switch
                checked={settings.emailNotif}
                onChange={(value) => setSettings((s) => ({ ...s, emailNotif: value }))}
                label="Nhắc hạn qua email (mô phỏng)"
                description="Bản demo không gửi email thật; tùy chọn được lưu lại để minh họa."
              />
            </div>
            <div className="cluster" style={{ justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <Button variant="primary" icon={Save} onClick={saveNotifications} loading={saving}>
                Lưu tùy chọn
              </Button>
            </div>
          </Card>

          <Card className="card--pad">
            <CardHead
              title="Dữ liệu mẫu & lưu trữ"
              sub="Toàn bộ dữ liệu bài học, bài nộp và tài khoản đang lưu trong LocalStorage của trình duyệt."
              icon={Database}
            />
            <div className="settings-list">
              <div className="setting-row">
                <div>
                  <strong>Khóa lưu trữ</strong>
                  <p className="small muted"><code>econplay.db.v1</code> · phiên <code>econplay.session.v1</code></p>
                </div>
                <span className="badge badge--neutral">LocalStorage</span>
              </div>
              <div className="setting-row">
                <div>
                  <strong>Khôi phục dữ liệu ban đầu</strong>
                  <p className="small muted">
                    Xóa mọi thay đổi bạn đã tạo và nạp lại bộ dữ liệu mẫu. Không thể hoàn tác.
                  </p>
                </div>
                <Button variant="danger" size="sm" icon={RotateCcw} onClick={() => setResetOpen(true)}>
                  Đặt lại
                </Button>
              </div>
            </div>
          </Card>

          <Card className="card--pad">
            <CardHead title="Phiên đăng nhập" sub={`Đang đăng nhập với vai trò ${roleLabel[user.role] || user.role}.`} icon={ShieldCheck} />
            <div className="settings-list">
              <div className="setting-row">
                <div>
                  <strong>{user.name}</strong>
                  <p className="small muted">{user.email} · {user.code}</p>
                </div>
                <Button variant="ghost" size="sm" icon={LogOut} onClick={handleLogout}>
                  Đăng xuất
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="stack" style={{ gap: '1rem' }}>
          <Card className="card--pad">
            <CardHead title="Thiết bị này" icon={Smartphone} />
            <dl className="kv-list">
              <div><dt>Trình duyệt</dt><dd>Chromium / qoder</dd></div>
              <div><dt>Lưu trữ</dt><dd>Cục bộ (LocalStorage)</dd></div>
              <div><dt>Đồng bộ đám mây</dt><dd>Tắt</dd></div>
              <div><dt>Phiên bản</dt><dd>EconPlay 1.0 · demo</dd></div>
            </dl>
          </Card>
          <div className="alert alert--info">
            <ShieldCheck size={17} />
            <span>
              Đây là ứng dụng học tập mô phỏng phía client. Không có máy chủ, không thu thập dữ liệu cá
              nhân thật.
            </span>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        busy={resetting}
        danger
        title="Khôi phục dữ liệu mẫu?"
        confirmLabel="Xóa thay đổi & khôi phục"
        message="Mọi tài khoản tự tạo, bài nộp, nhận xét và thay đổi cấu hình sẽ bị xóa. Bạn sẽ được đưa về trang đăng nhập với bộ dữ liệu mẫu ban đầu."
      />
    </>
  );
}
