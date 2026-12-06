import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Info,
  Timer,
} from 'lucide-react';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { difficultyLabel, dueLabel, fmtDateTime, num } from '../../utils/format.js';

export function StudentExam() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => {
    const [examSets, exercises, submissions, config] = await Promise.all([
      api.examSets.list(),
      api.exercises.list(),
      api.submissions.list(),
      api.config.get(),
    ]);
    const exam = examSets.find((e) => e.id === id) || null;
    return {
      exam,
      exercises: exam ? exam.exerciseIds.map((eid) => exercises.find((e) => e.id === eid)).filter(Boolean) : [],
      submissions: submissions.filter((s) => s.studentId === user.id),
      config,
    };
  }, [id, user.id]);

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/student/exercises" className="back-inline">
            <ArrowLeft size={15} /> Bài tập & đề kiểm tra
          </Link>
          <span className="eyebrow" style={{ marginTop: '0.8rem' }}>Đề kiểm tra</span>
          <h1>{data?.exam ? data.exam.title : 'Chi tiết đề kiểm tra'}</h1>
          {data?.exam ? <p>{data.exam.description}</p> : null}
        </div>
      </div>

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải đề kiểm tra…">
        {!data?.exam ? (
          <EmptyState
            icon={ClipboardList}
            title="Không tìm thấy đề kiểm tra"
            text="Đề có thể đã đóng hoặc không thuộc lớp của bạn."
            action={<Button variant="soft" to="/student/exercises">Về danh sách bài tập</Button>}
          />
        ) : data.exam.status !== 'published' || (data.exam.classId && data.exam.classId !== user.classId) ? (
          <EmptyState
            icon={ClipboardList}
            title="Đề kiểm tra chưa mở cho lớp của bạn"
            text="Giảng viên chưa phát hành đề này hoặc đề được giao cho lớp khác."
            action={<Button variant="soft" to="/student/exercises">Về danh sách bài tập</Button>}
          />
        ) : (
          <div className="exam-layout">
            <div className="stack" style={{ gap: '1rem' }}>
              <Card className="card--pad">
                <div className="cluster" style={{ gap: '0.6rem' }}>
                  <Badge tone="gold"><Timer size={12} /> {data.exam.duration} phút</Badge>
                  <Badge tone="neutral"><CalendarClock size={12} /> {dueLabel(data.exam.dueDate)}</Badge>
                  <Badge tone="info">{data.exercises.length} bài</Badge>
                </div>
                <h2 style={{ fontSize: '1.1rem', marginTop: '0.9rem' }}>Hướng dẫn làm bài</h2>
                <ul className="assumption-list" style={{ marginTop: '0.5rem' }}>
                  <li>Mỗi bài trong đề được nộp riêng; hạn nộp áp dụng cho toàn bộ đề.</li>
                  <li>Bạn có tối đa {data.config.maxAttempts} lượt cho mỗi bài, tính cả các lần làm trước đó.</li>
                  <li>Đồng hồ thời lượng chỉ mang tính mô phỏng trong bản demo; hệ thống không tự khóa khi hết giờ.</li>
                  <li>Điểm tự động hiển thị ngay sau khi nộp; điểm cuối cùng do giảng viên xác nhận.</li>
                </ul>
              </Card>

              {data.exercises.map((exercise, index) => {
                const latest = data.submissions
                  .filter((s) => s.exerciseId === exercise.id)
                  .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))[0];
                const state = latest ? latest.status : 'not_started';
                return (
                  <Card key={exercise.id} className="card--pad">
                    <div className="exam-item">
                      <span className="q-number">{index + 1}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="cluster" style={{ gap: '0.5rem' }}>
                          <strong>{exercise.title}</strong>
                          <StatusBadge status={state} />
                        </div>
                        <p className="small muted" style={{ marginTop: '0.25rem' }}>{exercise.description}</p>
                        <div className="cluster tiny muted" style={{ gap: '0.8rem', marginTop: '0.4rem' }}>
                          <span>{exercise.questions.length} câu</span>
                          <span>{exercise.maxScore} điểm</span>
                          <span>{difficultyLabel[exercise.difficulty]}</span>
                          {latest?.gradedAt ? <span><CheckCircle2 size={12} /> chấm {fmtDateTime(latest.gradedAt)}</span> : null}
                        </div>
                      </div>
                      <div className="exam-item__right">
                        {latest ? (
                          <>
                            <strong className="small">
                              {latest.score != null ? `${num(latest.score)}/${exercise.maxScore}` : 'Chờ chấm'}
                            </strong>
                            <Button size="sm" variant="soft" to={`/student/results/${latest.id}`}>Xem bài</Button>
                          </>
                        ) : (
                          <Button size="sm" variant="primary" to={`/student/exercises/${exercise.id}`} icon={ArrowRight}>
                            Làm bài
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            <aside className="exam-side">
              <Card className="card--pad" style={{ position: 'sticky', top: 'calc(var(--topbar-h) + 1rem)' }}>
                <CardHead title="Thông tin đề" icon={Clock3} />
                <dl className="kv-list">
                  <div><dt>Thời lượng</dt><dd>{data.exam.duration} phút</dd></div>
                  <div><dt>Hạn nộp</dt><dd>{dueLabel(data.exam.dueDate)}</dd></div>
                  <div><dt>Số bài</dt><dd>{data.exercises.length}</dd></div>
                  <div><dt>Tổng điểm</dt><dd>{data.exercises.reduce((sum, e) => sum + e.maxScore, 0)}</dd></div>
                </dl>
                <div className="alert alert--info" style={{ marginTop: '0.8rem' }}>
                  <Info size={16} />
                  <span>Đây là đề mô phỏng dùng dữ liệu mẫu. Không có giám sát thi thật.</span>
                </div>
              </Card>
            </aside>
          </div>
        )}
      </AsyncState>
    </>
  );
}
