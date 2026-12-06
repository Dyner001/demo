import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Clock3,
  ClipboardList,
  FileText,
  LineChart,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead, Stat } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { Progress } from '../../components/ui/Progress.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import {
  daysLeft,
  difficultyLabel,
  dueLabel,
  exerciseTypeLabel,
  fmtShortDate,
  num,
} from '../../utils/format.js';

export function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(
    () => api.dashboard.student(user.id),
    [user.id]
  );

  const firstName = user.name.split(' ').slice(-1)[0];

  return (
    <>
      <PageHeader
        eyebrow="Bảng điều khiển sinh viên"
        title={`Chào ${firstName}, hôm nay học gì?`}
        sub="Theo dõi tiến độ, làm bài tập và xem phản hồi mới nhất từ giảng viên."
        actions={
          <Button variant="primary" to="/student/graph" icon={LineChart}>
            Mở phòng học đồ thị
          </Button>
        }
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải bảng điều khiển…">
        {data ? <DashboardBody data={data} /> : null}
      </AsyncState>
    </>
  );
}

function DashboardBody({ data }) {
  const { progress, completion, avgScore, pendingCount, totalMinutes, upcoming, recentResults, examSets, classItem, exercises } = data;
  const nextTopic = progress.find((p) => p.mastery < 100) || progress[progress.length - 1];
  const nextMastery = nextTopic ? nextTopic.mastery : 0;
  const notStarted = exercises.filter((e) => e.status === 'not_started').length;

  return (
    <>
      <div className="stat-grid">
        <Stat
          label="Hoàn thành lộ trình"
          value={`${completion}%`}
          meta={`${progress.filter((p) => p.mastery >= 80).length}/${progress.length} chủ đề đạt 80%`}
          icon={Target}
        />
        <Stat
          label="Điểm trung bình"
          value={avgScore != null ? `${num(avgScore)}/10` : '—'}
          meta={`${data.gradedCount} bài đã được chấm`}
          icon={Award}
          iconTone="gold"
        />
        <Stat
          label="Đang chờ nhận xét"
          value={pendingCount}
          meta={pendingCount ? 'Giảng viên sẽ phản hồi sớm' : 'Không có bài chờ'}
          icon={Clock3}
          iconTone="blue"
        />
        <Stat
          label="Thời gian học"
          value={`${totalMinutes} phút`}
          meta="Tính từ hoạt động trong ứng dụng"
          icon={CalendarClock}
        />
      </div>

      <div className="dash-grid" style={{ marginTop: '1.25rem' }}>
        <div className="dash-col">
          {nextTopic ? (
            <section className="continue-card">
              <span className="continue-card__eyebrow">
                {nextMastery === 0 ? 'Bắt đầu chủ đề tiếp theo' : 'Tiếp tục học'}
              </span>
              <h2>{nextTopic.topic.title}</h2>
              <p>{nextTopic.topic.description}</p>
              <div className="continue-card__bar">
                <span style={{ width: `${nextMastery}%` }} />
              </div>
              <div className="continue-card__foot">
                <span className="continue-card__meta">
                  Đã nắm {nextMastery}% · {nextTopic.minutes} phút đã học
                  {nextTopic.lastActivityAt ? ` · lần cuối ${fmtShortDate(nextTopic.lastActivityAt)}` : ''}
                </span>
                <Button size="sm" to="/student/graph" icon={ArrowRight}>
                  {nextMastery === 0 ? 'Bắt đầu học' : 'Học tiếp'}
                </Button>
              </div>
            </section>
          ) : null}

          <Card className="card--pad">
            <CardHead
              title="Tiến độ theo chủ đề"
              sub="Mức độ nắm bài ước tính từ hoạt động học và điểm bài tập."
              action={<Link to="/student/results" className="small link-strong">Xem kết quả</Link>}
            />
            <div className="progress-list" style={{ marginTop: '1rem' }}>
              {progress.map((item) => (
                <div
                  key={item.topic.id}
                  className={`topic-line ${item.mastery === 0 ? 'topic-line--pending' : ''}`}
                >
                  <div className="topic-line__head">
                    <span className="topic-line__name">
                      <span className="dot" /> {item.topic.title}
                    </span>
                    <span className="topic-line__value">{item.mastery}%</span>
                  </div>
                  <Progress value={item.mastery} label={`Tiến độ ${item.topic.title}`} />
                  <span className="tiny muted">
                    {item.minutes ? `${item.minutes} phút học` : 'Chưa có hoạt động'}
                    {item.lastActivityAt ? ` · ${fmtShortDate(item.lastActivityAt)}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="card--pad">
            <CardHead
              title="Bài tập sắp tới"
              sub={`${notStarted} bài chưa làm trong lớp ${classItem ? classItem.code : 'của bạn'}.`}
              action={<Link to="/student/exercises" className="small link-strong">Tất cả bài tập</Link>}
            />
            {upcoming.length ? (
              <div className="task-list" style={{ marginTop: '0.9rem' }}>
                {upcoming.slice(0, 4).map((exercise) => {
                  const left = daysLeft(exercise.dueDate);
                  return (
                    <Link key={exercise.id} to={`/student/exercises/${exercise.id}`} className="task-card">
                      <span className={`task-card__icon ${left != null && left < 0 ? 'task-card__icon--late' : ''}`}>
                        <FileText />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span className="task-card__title">{exercise.title}</span>
                        <span className="task-card__meta">
                          <span>{exerciseTypeLabel[exercise.type] || exercise.type}</span>
                          <span>{difficultyLabel[exercise.difficulty] || exercise.difficulty}</span>
                          <span>{exercise.maxScore} điểm</span>
                        </span>
                      </span>
                      <span className="task-card__right">
                        <Badge tone={left != null && left <= 2 ? 'warning' : 'neutral'}>
                          {dueLabel(exercise.dueDate)}
                        </Badge>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={ClipboardList}
                title="Không còn bài nào chưa làm"
                text="Bạn đã nộp đủ bài tập được giao. Hãy xem lại kết quả hoặc luyện thêm trên đồ thị."
                action={<Button size="sm" variant="soft" to="/student/exercises">Xem bài đã làm</Button>}
              />
            )}
          </Card>

          {examSets.length ? (
            <Card className="card--pad">
              <CardHead title="Đề kiểm tra đang mở" sub="Làm theo thứ tự, có đồng hồ đếm ngược mô phỏng." icon={ClipboardList} />
              <div className="grid grid-2" style={{ marginTop: '0.9rem' }}>
                {examSets.map((exam) => (
                  <div key={exam.id} className="mini-exam">
                    <span className="badge badge--info">{exam.duration} phút</span>
                    <strong>{exam.title}</strong>
                    <p className="small muted">{exam.exercises.length} bài · {dueLabel(exam.dueDate)}</p>
                    <Button size="sm" variant="soft" to={`/student/exams/${exam.id}`} icon={ArrowRight}>
                      Vào đề
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="dash-col">
          <Card className="card--pad">
            <CardHead
              title="Kết quả gần đây"
              sub="Bài đã được giảng viên chấm."
              action={<Link to="/student/results" className="small link-strong">Tất cả</Link>}
            />
            {recentResults.length ? (
              <div className="list" style={{ marginTop: '0.6rem' }}>
                {recentResults.map((result) => (
                  <Link key={result.id} to={`/student/results/${result.id}`} className="list-row">
                    <span className="list-row__icon list-row__icon--gold"><Award /></span>
                    <span className="list-row__body">
                      <span className="list-row__title">{result.exerciseTitle}</span>
                      <span className="list-row__meta">{fmtShortDate(result.gradedAt)} · {result.percent}%</span>
                    </span>
                    <span className="list-row__right">
                      <strong className="score-mini">{num(result.score)}<small>/{result.maxScore}</small></strong>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState title="Chưa có bài được chấm" text="Kết quả sẽ xuất hiện sau khi giảng viên nhận xét." />
            )}
          </Card>

          <Card className="card--pad">
            <CardHead title="Thao tác nhanh" icon={Sparkles} />
            <div className="quick-grid" style={{ marginTop: '0.8rem' }}>
              <Link to="/student/graph" className="quick-action">
                <LineChart />
                <strong>Đồ thị cầu – cung</strong>
                <span>Kéo tham số, xem P* thay đổi</span>
              </Link>
              <Link to="/student/simulation" className="quick-action">
                <SlidersHorizontal />
                <strong>Mô phỏng chính sách</strong>
                <span>Thuế, trợ cấp, giá trần/sàn</span>
              </Link>
              <Link to="/student/exercises" className="quick-action">
                <ClipboardList />
                <strong>Bài tập</strong>
                <span>{notStarted} bài đang chờ bạn</span>
              </Link>
              <Link to="/student/results" className="quick-action">
                <BookOpen />
                <strong>Kết quả & phản hồi</strong>
                <span>Xem lời giải và nhận xét</span>
              </Link>
            </div>
          </Card>

          {classItem ? (
            <Card className="card--pad">
              <CardHead title="Lớp của bạn" sub={classItem.name} />
              <dl className="kv-list" style={{ marginTop: '0.6rem' }}>
                <div><dt>Mã lớp</dt><dd>{classItem.code}</dd></div>
                <div><dt>Học kỳ</dt><dd>{classItem.semester}</dd></div>
                <div><dt>Lịch học</dt><dd>{classItem.schedule || '—'}</dd></div>
                <div><dt>Phòng</dt><dd>{classItem.room || '—'}</dd></div>
                <div><dt>Trạng thái</dt><dd><StatusBadge status={classItem.status} /></dd></div>
              </dl>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
