import { Link } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  BookOpenCheck,
  ClipboardList,
  GraduationCap,
  Layers3,
  LogIn,
  PencilRuler,
  ShieldAlert,
  UserCog,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead, Stat } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Dot } from '../../components/ui/Badge.jsx';
import { AsyncState } from '../../components/ui/Feedback.jsx';
import { BarChart, DonutChart } from '../../components/charts/MiniCharts.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { numInt, pct, timeAgo } from '../../utils/format.js';

const ACTIVITY_ICON = {
  login: LogIn,
  submit: ClipboardList,
  grade: BookOpenCheck,
  graph: PencilRuler,
  topic: Layers3,
};

export function AdminDashboard() {
  const { data, loading, error, reload } = useAsync(() => api.dashboard.admin(), []);

  return (
    <>
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Bảng điều khiển hệ thống"
        sub="Tổng quan người dùng, lớp học, kết quả học tập và hoạt động gần đây trên EconPlay."
        actions={
          <>
            <Button variant="soft" icon={Users} to="/admin/users">Quản lý tài khoản</Button>
            <Button variant="primary" icon={UserCog} to="/admin/settings">Cấu hình</Button>
          </>
        }
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tổng hợp số liệu hệ thống…">
        {data ? (
          <div className="stack" style={{ gap: '1.25rem' }}>
            <div className="stat-grid">
              <Stat label="Tổng tài khoản" value={numInt(data.totalUsers)} meta={`${data.activeUsers} đang hoạt động`} icon={Users} />
              <Stat label="Lớp học" value={numInt(data.classes.length)} meta={`${data.classes.filter((c) => c.status === 'active').length} lớp đang mở`} icon={Layers3} iconTone="blue" />
              <Stat label="Bài chờ chấm" value={numInt(data.pendingSubmissions)} meta={`${data.gradedSubmissions} bài đã chấm`} icon={ClipboardList} iconTone="gold" />
              <Stat label="Điểm trung bình" value={data.avgPercent != null ? pct(data.avgPercent) : '—'} meta="Trên tất cả bài đã chấm" icon={GraduationCap} />
            </div>

            <div className="admin-split">
              <Card className="card--pad">
                <CardHead
                  title="Người dùng theo vai trò"
                  sub={`Tổng ${data.totalUsers} tài khoản, ${data.disabledUsers} đang tạm khóa`}
                  action={<Button size="sm" variant="ghost" to="/admin/users">Xem danh sách</Button>}
                />
                <DonutChart
                  segments={[
                    { label: 'Sinh viên', value: data.usersByRole.student, color: 'var(--brand)' },
                    { label: 'Giảng viên', value: data.usersByRole.teacher, color: 'var(--info)' },
                    { label: 'Quản trị viên', value: data.usersByRole.admin, color: 'var(--accent)' },
                  ]}
                  centerLabel="tài khoản"
                />
              </Card>

              <Card className="card--pad">
                <CardHead title="Tình trạng hệ thống" sub="Dữ liệu mô phỏng lưu trong trình duyệt" />
                <div className="system-status">
                  <div className="status-row">
                    <Dot />
                    <span className="status-row__label">Cơ sở dữ liệu LocalStorage</span>
                    <span className="status-row__value">Hoạt động</span>
                  </div>
                  <div className="status-row">
                    <Dot />
                    <span className="status-row__label">Đăng nhập & phân quyền</span>
                    <span className="status-row__value">Hoạt động</span>
                  </div>
                  <div className="status-row">
                    <Dot tone={data.pendingSubmissions > 10 ? 'warn' : 'success'} />
                    <span className="status-row__label">Hàng đợi chấm bài</span>
                    <span className="status-row__value">{data.pendingSubmissions} bài</span>
                  </div>
                  <div className="status-row">
                    <Dot tone={data.disabledUsers > 0 ? 'warn' : 'success'} />
                    <span className="status-row__label">Tài khoản bị tạm khóa</span>
                    <span className="status-row__value">{data.disabledUsers} tài khoản</span>
                  </div>
                  <div className="status-row">
                    <ShieldAlert size={14} color="var(--muted)" aria-hidden="true" />
                    <span className="status-row__label">Dịch vụ AI thật</span>
                    <span className="status-row__value">Không sử dụng</span>
                  </div>
                </div>
                <Link to="/admin/settings" className="link-arrow" style={{ marginTop: '0.75rem', display: 'inline-flex' }}>
                  Mở cấu hình hệ thống
                </Link>
              </Card>
            </div>

            <div className="admin-split">
              <Card className="card--pad">
                <CardHead title="Phân bố điểm đã chấm" sub="Theo thang điểm 10, quy đổi phần trăm" />
                <BarChart data={data.bands} height={170} />
              </Card>

              <Card className="card--pad">
                <CardHead
                  title="Hoạt động gần đây"
                  sub="6 sự kiện mới nhất"
                  action={<ActivityIcon size={16} color="var(--muted)" aria-hidden="true" />}
                />
                <ul className="activity">
                  {data.activity.map((item) => {
                    const Icon = ACTIVITY_ICON[item.type] || ActivityIcon;
                    return (
                      <li className="activity__item" key={item.id}>
                        <span className="activity__dot"><Icon aria-hidden="true" /></span>
                        <div className="activity__body">
                          <p className="activity__text"><strong>{item.actorName}</strong> {item.text}</p>
                          <span className="activity__time">{timeAgo(item.at)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </div>

            <Card className="card--pad">
              <CardHead
                title="Lớp học trên hệ thống"
                sub={`${data.classes.length} lớp · ${data.exercises.total} bài tập · ${data.exercises.published} đã phát hành`}
                action={<Button size="sm" variant="ghost" to="/admin/classes">Quản lý lớp</Button>}
              />
              <div className="table-wrap">
                <table className="table">
                  <caption className="sr-only">Thống kê lớp học</caption>
                  <thead>
                    <tr>
                      <th scope="col">Lớp</th>
                      <th scope="col">Giảng viên</th>
                      <th scope="col">Sinh viên</th>
                      <th scope="col">Chờ chấm</th>
                      <th scope="col">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.classes.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="user-cell">
                            <span className="badge badge--neutral">{item.code}</span>
                            <div style={{ minWidth: 0 }}>
                              <span className="cell-title">{item.name}</span>
                              <span className="cell-sub">{item.semester}</span>
                            </div>
                          </div>
                        </td>
                        <td className="small">{item.teacherName}</td>
                        <td className="small">{item.studentCount}</td>
                        <td className="small">{item.pendingCount}</td>
                        <td>
                          <span className={`badge ${item.status === 'active' ? 'badge--success' : 'badge--neutral'}`}>
                            {item.status === 'active' ? 'Đang mở' : 'Lưu trữ'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        ) : null}
      </AsyncState>
    </>
  );
}
