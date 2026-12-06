import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FilePlus2,
  GraduationCap,
  LayoutGrid,
  LineChart,
  PenLine,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead, Stat } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { BarChart } from '../../components/charts/MiniCharts.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { num, timeAgo } from '../../utils/format.js';

export function TeacherDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(
    () => api.dashboard.teacher(user.id),
    [user.id]
  );

  return (
    <>
      <PageHeader
        eyebrow="Bảng điều khiển giảng viên"
        title={`Xin chào, ${user.name.split(' ').slice(-1)[0]}`}
        sub="Tổng quan lớp phụ trách, bài nộp cần chấm và phân bố điểm của sinh viên."
        actions={
          <div className="cluster">
            <Button variant="ghost" to="/teacher/exercises" icon={FilePlus2}>Tạo bài tập</Button>
            <Button variant="primary" to="/teacher/grading" icon={ClipboardCheck}>
              Chấm bài {data?.pending?.length ? `(${data.pending.length})` : ''}
            </Button>
          </div>
        }
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải bảng điều khiển…">
        {data ? (
          <>
            <div className="stat-grid">
              <Stat
                label="Lớp phụ trách"
                value={data.classes.length}
                meta={`${data.students.length} sinh viên đang theo học`}
                icon={LayoutGrid}
              />
              <Stat
                label="Bài chờ chấm"
                value={data.pending.length}
                meta={data.pending.length ? 'Cần phản hồi sớm' : 'Đã xử lý hết'}
                icon={ClipboardCheck}
                iconTone={data.pending.length ? 'gold' : ''}
              />
              <Stat
                label="Điểm trung bình lớp"
                value={data.avgPercent != null ? `${num(data.avgPercent / 10, 1)}/10` : '—'}
                meta={`${data.gradedCount} bài đã chấm`}
                icon={GraduationCap}
              />
              <Stat
                label="Ngân hàng nội dung"
                value={data.exerciseCount}
                meta={`${data.topicCount} chủ đề đã phát hành`}
                icon={BookOpen}
                iconTone="blue"
              />
            </div>

            <div className="dash-grid" style={{ marginTop: '1.25rem' }}>
              <div className="dash-col">
                <Card className="card--pad">
                  <CardHead
                    title="Lớp đang phụ trách"
                    sub="Mức nắm bài trung bình của sinh viên trong lớp."
                    icon={Users}
                  />
                  <div className="class-cards" style={{ marginTop: '0.9rem' }}>
                    {data.classes.map((classItem) => (
                      <div key={classItem.id} className="class-card">
                        <div className="between">
                          <div>
                            <span className="eyebrow" style={{ fontSize: '0.6rem' }}>{classItem.code}</span>
                            <strong style={{ display: 'block', marginTop: '0.15rem' }}>{classItem.name}</strong>
                            <span className="tiny muted">{classItem.schedule} · {classItem.room}</span>
                          </div>
                          <StatusBadge status={classItem.status} />
                        </div>
                        <div className="metric-strip" style={{ marginTop: '0.8rem' }}>
                          <div className="metric-box">
                            <span className="metric-box__label">Sinh viên</span>
                            <span className="metric-box__value">{classItem.studentCount}</span>
                          </div>
                          <div className="metric-box">
                            <span className="metric-box__label">Chờ chấm</span>
                            <span className="metric-box__value">{classItem.pendingCount}</span>
                          </div>
                          <div className="metric-box metric-box--gold">
                            <span className="metric-box__label">Nắm bài</span>
                            <span className="metric-box__value">{classItem.avgMastery}<small>%</small></span>
                          </div>
                        </div>
                        <div className="cluster" style={{ justifyContent: 'flex-end', marginTop: '0.8rem' }}>
                          <Button size="sm" variant="ghost" to="/teacher/grading">Bài cần chấm</Button>
                          <Button size="sm" variant="soft" to="/teacher/topics" icon={BookOpen}>Nội dung lớp</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="card--pad">
                  <CardHead
                    title="Bài nộp cần chấm"
                    sub="Danh sách mới nhất trong các lớp bạn phụ trách."
                    action={<Link to="/teacher/grading" className="small link-strong">Xem tất cả</Link>}
                  />
                  {data.pending.length ? (
                    <div className="list" style={{ marginTop: '0.6rem' }}>
                      {data.pending.slice(0, 5).map((submission) => (
                        <div key={submission.id} className="list-row">
                          <Avatar name={submission.studentName} color={submission.studentColor} />
                          <span className="list-row__body">
                            <span className="list-row__title">{submission.studentName}</span>
                            <span className="list-row__meta">
                              {submission.exerciseTitle} · {submission.className} · nộp {timeAgo(submission.submittedAt)} · tự chấm {num(submission.autoScore)}/{submission.maxScore}
                            </span>
                          </span>
                          <span className="list-row__right">
                            <Button size="sm" variant="soft" to={`/teacher/grading/${submission.id}`} icon={PenLine}>
                              Chấm
                            </Button>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={ClipboardCheck} title="Đã chấm hết bài nộp" text="Khi sinh viên nộp bài mới, danh sách sẽ xuất hiện ở đây." />
                  )}
                </Card>
              </div>

              <div className="dash-col">
                <Card className="card--pad">
                  <CardHead title="Phân bố điểm" sub="Theo phần trăm điểm các bài đã chấm." icon={LineChart} />
                  <div style={{ marginTop: '0.8rem' }}>
                    <BarChart data={data.bands} unit="bài" height={170} />
                  </div>
                  <div className="between small muted" style={{ marginTop: '0.5rem' }}>
                    <span>Điểm trung bình</span>
                    <strong>{data.avgPercent != null ? `${num(data.avgPercent, 0)}%` : '—'}</strong>
                  </div>
                </Card>

                <Card className="card--pad">
                  <CardHead title="Tạo nội dung mới" icon={FilePlus2} />
                  <div className="quick-grid" style={{ marginTop: '0.8rem' }}>
                    <Link to="/teacher/builder" className="quick-action">
                      <LineChart />
                      <strong>Đồ thị & mô phỏng</strong>
                      <span>Thiết kế bài giảng trực quan</span>
                    </Link>
                    <Link to="/teacher/exercises" className="quick-action">
                      <FilePlus2 />
                      <strong>Bài tập mới</strong>
                      <span>Soạn câu hỏi, đáp án, lời giải</span>
                    </Link>
                    <Link to="/teacher/topics" className="quick-action">
                      <BookOpen />
                      <strong>Chủ đề & khái niệm</strong>
                      <span>Quản lý nội dung môn học</span>
                    </Link>
                    <Link to="/teacher/grading" className="quick-action">
                      <PenLine />
                      <strong>Chấm & nhận xét</strong>
                      <span>Rubric và phản hồi chi tiết</span>
                    </Link>
                  </div>
                </Card>

                <Card className="card--pad">
                  <CardHead title="Hoạt động gần đây" sub="Bài nộp mới trong lớp." />
                  <div className="list">
                    {data.submissions.slice(0, 4).map((submission) => (
                      <div key={submission.id} className="list-row">
                        <span className={`list-row__icon ${submission.status === 'pending' ? 'list-row__icon--gold' : 'list-row__icon--blue'}`}>
                          <ClipboardCheck />
                        </span>
                        <span className="list-row__body">
                          <span className="list-row__title">{submission.studentName}</span>
                          <span className="list-row__meta">{submission.exerciseTitle} · {timeAgo(submission.submittedAt)}</span>
                        </span>
                        <span className="list-row__right">
                          <Badge tone={submission.status === 'pending' ? 'warning' : 'success'}>
                            {submission.status === 'pending' ? 'Chờ chấm' : `${num(submission.score)}/${submission.maxScore}`}
                          </Badge>
                        </span>
                      </div>
                    ))}
                  </div>
                  <Link to="/teacher/grading" className="small link-strong" style={{ display: 'inline-flex', gap: 4, marginTop: '0.8rem' }}>
                    Mở trang chấm bài <ArrowRight size={13} />
                  </Link>
                </Card>
              </div>
            </div>
          </>
        ) : null}
      </AsyncState>
    </>
  );
}
