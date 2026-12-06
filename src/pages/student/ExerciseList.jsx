import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  ClipboardList,
  Clock3,
  FileText,
  Search,
  Sparkles,
  Timer,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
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

export function ExerciseList() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => {
    const [exercises, submissions, examSets, topics, config] = await Promise.all([
      api.exercises.list(),
      api.submissions.list(),
      api.examSets.list(),
      api.topics.list(),
      api.config.get(),
    ]);
    return { exercises, submissions, examSets, topics, config };
  }, [user.id]);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [topicId, setTopicId] = useState('all');

  const rows = useMemo(() => {
    if (!data) return [];
    const latest = new Map();
    data.submissions
      .filter((s) => s.studentId === user.id)
      .forEach((s) => {
        const current = latest.get(s.exerciseId);
        if (!current || new Date(s.submittedAt) > new Date(current.submittedAt)) latest.set(s.exerciseId, s);
      });
    return data.exercises
      .filter((e) => e.status === 'published' && (!e.classId || e.classId === user.classId))
      .map((exercise) => ({
        ...exercise,
        submission: latest.get(exercise.id) || null,
        attempts: data.submissions.filter((s) => s.studentId === user.id && s.exerciseId === exercise.id).length,
      }))
      .filter((exercise) => {
        if (topicId !== 'all' && exercise.topicId !== topicId) return false;
        const state = exercise.submission ? exercise.submission.status : 'not_started';
        if (status !== 'all' && state !== status) return false;
        if (search.trim() && !exercise.title.toLowerCase().includes(search.trim().toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));
  }, [data, user.id, user.classId, search, status, topicId]);

  const exams = useMemo(() => {
    if (!data) return [];
    return data.examSets.filter(
      (es) => es.status === 'published' && (!es.classId || es.classId === user.classId)
    );
  }, [data, user.classId]);

  return (
    <>
      <PageHeader
        eyebrow="Học tập"
        title="Bài tập của tôi"
        sub="Làm bài, theo dõi trạng thái chấm và mở lại kết quả kèm lời giải từng bước."
        actions={
          <Button variant="soft" to="/student/results" icon={Sparkles}>
            Kết quả & phản hồi
          </Button>
        }
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải danh sách bài tập…">
        {data ? (
          <div className="stack" style={{ gap: '1.25rem' }}>
            {exams.length ? (
              <Card className="card--pad">
                <CardHead
                  title="Đề kiểm tra đang mở"
                  sub="Bài làm trong đề được nộp riêng, đồng hồ chỉ mang tính mô phỏng."
                  icon={ClipboardList}
                />
                <div className="grid grid-2" style={{ marginTop: '0.9rem' }}>
                  {exams.map((exam) => (
                    <div key={exam.id} className="exam-banner">
                      <div>
                        <span className="badge badge--gold"><Timer size={12} /> {exam.duration} phút</span>
                        <strong>{exam.title}</strong>
                        <p className="small muted">
                          {exam.exerciseIds.length} bài · {dueLabel(exam.dueDate)}
                        </p>
                      </div>
                      <Button size="sm" variant="secondary" to={`/student/exams/${exam.id}`} icon={ArrowRight}>
                        Vào đề
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            <Card className="card--pad">
              <div className="toolbar">
                <div className="search-field">
                  <Search size={16} aria-hidden="true" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm theo tên bài tập…"
                    aria-label="Tìm bài tập"
                  />
                </div>
                <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc theo trạng thái">
                  <option value="all">Tất cả trạng thái</option>
                  <option value="not_started">Chưa làm</option>
                  <option value="pending">Chờ chấm</option>
                  <option value="graded">Đã chấm</option>
                </Select>
                <Select value={topicId} onChange={(e) => setTopicId(e.target.value)} aria-label="Lọc theo chủ đề">
                  <option value="all">Tất cả chủ đề</option>
                  {data.topics
                    .filter((t) => t.status !== 'archived')
                    .map((topic) => (
                      <option key={topic.id} value={topic.id}>{topic.title}</option>
                    ))}
                </Select>
                <span className="toolbar__count">{rows.length} bài</span>
              </div>

              {rows.length ? (
                <div className="exercise-list" style={{ marginTop: '1rem' }}>
                  {rows.map((exercise) => {
                    const state = exercise.submission ? exercise.submission.status : 'not_started';
                    const left = daysLeft(exercise.dueDate);
                    const usedAll = exercise.attempts >= data.config.maxAttempts;
                    return (
                      <div key={exercise.id} className="exercise-card">
                        <span className={`exercise-card__icon ${state === 'graded' ? 'is-done' : ''}`}>
                          <FileText />
                        </span>
                        <div className="exercise-card__body">
                          <div className="cluster" style={{ gap: '0.45rem' }}>
                            <strong className="exercise-card__title">{exercise.title}</strong>
                            <StatusBadge status={state} />
                            <Badge tone={exercise.difficulty === 'advanced' ? 'danger' : exercise.difficulty === 'intermediate' ? 'info' : 'neutral'}>
                              {difficultyLabel[exercise.difficulty]}
                            </Badge>
                          </div>
                          <p className="small muted exercise-card__desc">{exercise.description}</p>
                          <div className="exercise-card__meta">
                            <span><FileText size={13} /> {exercise.questions.length} câu · {exercise.maxScore} điểm</span>
                            <span><Clock3 size={13} /> {dueLabel(exercise.dueDate)}</span>
                            <span><CalendarClock size={13} /> {exercise.attempts}/{data.config.maxAttempts} lượt đã dùng</span>
                            <span>{exerciseTypeLabel[exercise.type]}</span>
                          </div>
                        </div>
                        <div className="exercise-card__action">
                          {state === 'not_started' ? (
                            <Button
                              size="sm"
                              variant={usedAll ? 'ghost' : 'primary'}
                              to={usedAll ? undefined : `/student/exercises/${exercise.id}`}
                              disabled={usedAll}
                              icon={ArrowRight}
                            >
                              {usedAll ? 'Hết lượt' : 'Làm bài'}
                            </Button>
                          ) : state === 'pending' ? (
                            <Button size="sm" variant="soft" to={`/student/results/${exercise.submission.id}`}>
                              Xem bài nộp
                            </Button>
                          ) : (
                            <div className="exercise-card__score">
                              <strong>{num(exercise.submission.score)}<small>/{exercise.maxScore}</small></strong>
                              <span>{fmtShortDate(exercise.submission.gradedAt)}</span>
                              <Link to={`/student/results/${exercise.submission.id}`} className="small link-strong">
                                Xem nhận xét
                              </Link>
                            </div>
                          )}
                          {left != null && left < 0 && state === 'not_started' ? (
                            <span className="tiny" style={{ color: 'var(--danger)' }}>Đã quá hạn</span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={ClipboardList}
                  title="Không có bài tập phù hợp"
                  text="Thử xóa bộ lọc hoặc chọn chủ đề khác. Bài tập mới sẽ xuất hiện khi giảng viên phát hành."
                  action={
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() => { setSearch(''); setStatus('all'); setTopicId('all'); }}
                    >
                      Xóa bộ lọc
                    </Button>
                  }
                />
              )}
            </Card>
          </div>
        ) : null}
      </AsyncState>
    </>
  );
}
