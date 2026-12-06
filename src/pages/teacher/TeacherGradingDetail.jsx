import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Lightbulb,
  MessageSquare,
  Save,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Textarea } from '../../components/ui/Field.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { autoGrade, checkAnswer } from '../../utils/economics.js';
import { fmtDateTime, num } from '../../utils/format.js';

const DEFAULT_CRITERIA = [
  { name: 'Phương pháp và lập luận', max: 4, score: 0 },
  { name: 'Tính toán chính xác', max: 4, score: 0 },
  { name: 'Trình bày và kết luận kinh tế', max: 2, score: 0 },
];

export function TeacherGradingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [submissions, exercises, users, classes] = await Promise.all([
      api.submissions.list(),
      api.exercises.list(),
      api.users.list(),
      api.classes.list(),
    ]);
    const submission = submissions.find((s) => s.id === id) || null;
    return {
      submission,
      exercise: submission ? exercises.find((e) => e.id === submission.exerciseId) : null,
      student: submission ? users.find((u) => u.id === submission.studentId) : null,
      myClasses: classes.filter((c) => c.teacherId === user.id),
    };
  }, [id, user.id]);

  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const submission = data?.submission;
  const exercise = data?.exercise;

  useEffect(() => {
    if (!submission) return;
    setScore(submission.score != null ? String(submission.score) : '');
    setFeedback(submission.feedback || '');
    setCriteria(
      submission.criteria?.length
        ? submission.criteria.map((c) => ({ ...c }))
        : DEFAULT_CRITERIA.map((c) => ({ ...c }))
    );
  }, [submission?.id, submission?.score, submission?.feedback, submission?.criteria]);

  const allowed = useMemo(() => {
    if (!data || !submission) return false;
    return data.myClasses.some((c) => c.id === submission.classId);
  }, [data, submission]);

  const auto = useMemo(
    () => (exercise && submission ? autoGrade(exercise, submission.answers) : null),
    [exercise, submission]
  );

  function updateCriterion(index, value) {
    const numeric = Number(value);
    setCriteria((list) =>
      list.map((item, i) =>
        i === index
          ? { ...item, score: Number.isFinite(numeric) ? Math.max(0, Math.min(item.max, numeric)) : 0 }
          : item
      )
    );
  }

  function useAutoScore() {
    if (!auto) return;
    setScore(String(auto.score));
    const ratio = auto.maxScore ? auto.score / auto.maxScore : 0;
    setCriteria((list) =>
      list.map((item) => ({ ...item, score: Math.round(item.max * ratio * 2) / 2 }))
    );
    toast.info('Đã điền điểm tự động. Bạn vẫn nên kiểm tra lại phần trình bày.');
  }

  function applyRubricTotal() {
    const total = criteria.reduce((sum, item) => sum + item.score, 0);
    setScore(String(Math.round(total * 10) / 10));
  }

  async function handleSave(event) {
    event?.preventDefault();
    setFormError('');
    const numeric = Number(score);
    if (!Number.isFinite(numeric)) {
      setFormError('Vui lòng nhập điểm số hợp lệ.');
      return;
    }
    if (numeric < 0 || numeric > exercise.maxScore) {
      setFormError(`Điểm phải nằm trong khoảng 0 đến ${exercise.maxScore}.`);
      return;
    }
    if (!feedback.trim()) {
      setFormError('Hãy viết nhận xét ngắn cho sinh viên trước khi công bố điểm.');
      return;
    }
    setSaving(true);
    try {
      await api.submissions.grade(submission.id, { score: numeric, feedback, criteria }, user.id);
      toast.success('Đã lưu điểm và gửi nhận xét cho sinh viên.');
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu điểm.');
    } finally {
      setSaving(false);
    }
  }

  const rubricTotal = criteria.reduce((sum, item) => sum + item.score, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/teacher/grading" className="back-inline">
            <ArrowLeft size={15} /> Chấm bài
          </Link>
          <span className="eyebrow" style={{ marginTop: '0.8rem' }}>Chấm bài nộp</span>
          <h1>{exercise ? exercise.title : 'Chi tiết bài nộp'}</h1>
          {submission && data?.student ? (
            <p>
              {data.student.name} · {data.student.code} · nộp lúc {fmtDateTime(submission.submittedAt)}
            </p>
          ) : null}
        </div>
      </div>

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải bài nộp…">
        {!submission || !exercise ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Không tìm thấy bài nộp"
            text="Bài nộp có thể đã bị xóa hoặc đường dẫn không đúng."
            action={<Button variant="soft" to="/teacher/grading">Về danh sách chấm bài</Button>}
          />
        ) : !allowed ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Bài nộp không thuộc lớp bạn phụ trách"
            text="Bạn chỉ có thể chấm bài của sinh viên trong lớp mình dạy."
            action={<Button variant="soft" to="/teacher/grading">Về danh sách chấm bài</Button>}
          />
        ) : (
          <div className="grade-layout">
            <div className="stack" style={{ gap: '1rem' }}>
              <Card className="card--pad">
                <div className="between" style={{ gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="cluster" style={{ gap: '0.7rem' }}>
                    <Avatar name={data.student?.name || 'Sinh viên'} color={data.student?.color} />
                    <div>
                      <strong style={{ display: 'block' }}>{data.student?.name}</strong>
                      <span className="tiny muted">{data.student?.code} · {data.student?.email}</span>
                    </div>
                  </div>
                  <div className="cluster" style={{ gap: '0.4rem' }}>
                    <StatusBadge status={submission.status} />
                    <Badge tone="neutral">Tự chấm {num(auto.score)}/{auto.maxScore}</Badge>
                  </div>
                </div>
                <div className="metric-strip" style={{ marginTop: '1rem' }}>
                  <div className="metric-box">
                    <span className="metric-box__label">Câu đúng tự động</span>
                    <span className="metric-box__value">{auto.perQuestion.filter((q) => q.correct).length}<small>/{exercise.questions.length}</small></span>
                  </div>
                  <div className="metric-box metric-box--gold">
                    <span className="metric-box__label">Điểm tự động</span>
                    <span className="metric-box__value">{num(auto.score)}<small>/{exercise.maxScore}</small></span>
                  </div>
                  <div className={`metric-box ${submission.status === 'graded' ? 'metric-box--good' : ''}`}>
                    <span className="metric-box__label">Điểm đã cho</span>
                    <span className="metric-box__value">{submission.score != null ? num(submission.score) : '—'}<small>/{exercise.maxScore}</small></span>
                  </div>
                </div>
              </Card>

              <Card className="card--pad">
                <CardHead title="Bài làm của sinh viên" sub="So sánh câu trả lời với đáp án và lời giải mẫu." icon={ClipboardCheck} />
                <div className="stack" style={{ gap: '1rem', marginTop: '0.9rem' }}>
                  {exercise.questions.map((question, index) => {
                    const given = submission.answers?.[question.id];
                    const result = checkAnswer(question, given);
                    const per = auto.perQuestion.find((p) => p.id === question.id);
                    return (
                      <div key={question.id} className="answer-review">
                        <div className="answer-review__head">
                          <span className="q-number">{index + 1}</span>
                          <p className="answer-review__prompt">{question.prompt}</p>
                          <span className={`answer-pill ${result.correct ? 'answer-pill--ok' : 'answer-pill--no'}`}>
                            {result.correct ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                            {per ? `${per.points}/${question.points} đ` : '—'}
                          </span>
                        </div>
                        <div className="answer-review__given">
                          <span>Sinh viên trả lời</span>
                          <strong>{given != null && String(given) !== '' ? String(given) : 'Bỏ trống'}{question.unit ? ` ${question.unit}` : ''}</strong>
                        </div>
                        <div className="answer-review__given">
                          <span>Đáp án đúng</span>
                          <strong>{String(question.answer)}{question.unit ? ` ${question.unit}` : ''}</strong>
                        </div>
                        {question.solution?.length ? (
                          <div className="solution" style={{ marginTop: '0.7rem' }}>
                            <span className="solution__label"><Lightbulb size={14} /> Lời giải mẫu</span>
                            <ol>
                              {question.solution.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            <aside className="grade-side">
              <Card className="card--pad" style={{ position: 'sticky', top: 'calc(var(--topbar-h) + 1rem)' }}>
                <CardHead title="Cho điểm & nhận xét" icon={MessageSquare} sub="Điểm sẽ hiển thị ngay trong kết quả của sinh viên." />
                <form onSubmit={handleSave} className="stack" style={{ gap: '0.9rem', marginTop: '0.9rem' }}>
                  {formError ? <div className="alert alert--danger">{formError}</div> : null}

                  <div className="rubric">
                    {criteria.map((criterion, index) => (
                      <div key={criterion.name} className="criteria-row">
                        <div className="criteria-row__name">
                          {criterion.name}
                          <small>Tối đa {criterion.max} điểm</small>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          max={criterion.max}
                          step="0.5"
                          value={criterion.score}
                          onChange={(e) => updateCriterion(index, e.target.value)}
                          aria-label={criterion.name}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="cluster" style={{ gap: '0.4rem' }}>
                    <Button size="sm" variant="ghost" icon={Wand2} onClick={applyRubricTotal}>
                      Tổng rubric {num(rubricTotal)} điểm
                    </Button>
                    <Button size="sm" variant="ghost" icon={Sparkles} onClick={useAutoScore}>
                      Dùng điểm tự động
                    </Button>
                  </div>

                  <div className="grade-total">
                    <div>
                      <span className="tiny muted">Điểm công bố</span>
                      <strong>{num(Number(score) || 0)}<small>/{exercise.maxScore}</small></strong>
                    </div>
                    <div style={{ width: 110 }}>
                      <Input
                        type="number"
                        min="0"
                        max={exercise.maxScore}
                        step="0.1"
                        value={score}
                        onChange={(e) => setScore(e.target.value)}
                        aria-label="Điểm công bố"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <Textarea
                    rows={6}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Nhận xét cụ thể: điểm mạnh, lỗi cần sửa, gợi ý ôn tập…"
                    aria-label="Nhận xét cho sinh viên"
                  />

                  <Button type="submit" variant="primary" block icon={Save} loading={saving}>
                    {submission.status === 'graded' ? 'Cập nhật điểm & nhận xét' : 'Công bố điểm & nhận xét'}
                  </Button>
                  {submission.status === 'graded' ? (
                    <p className="tiny muted" style={{ textAlign: 'center' }}>
                      Đã chấm lúc {fmtDateTime(submission.gradedAt)}. Cập nhật sẽ thay thế nhận xét cũ.
                    </p>
                  ) : (
                    <p className="tiny muted" style={{ textAlign: 'center' }}>
                      Sau khi công bố, sinh viên nhận thông báo và xem được điểm trong trang kết quả.
                    </p>
                  )}
                </form>
              </Card>
            </aside>
          </div>
        )}
      </AsyncState>
    </>
  );
}
