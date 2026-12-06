import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileText,
  Info,
  Lightbulb,
  Send,
  XCircle,
} from 'lucide-react';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Field.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { ConfirmDialog } from '../../components/ui/Modal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { scoreTone } from '../../utils/economics.js';
import {
  difficultyLabel,
  dueLabel,
  exerciseTypeLabel,
  num,
} from '../../utils/format.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function ExerciseTake() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error: loadError, reload } = useAsync(async () => {
    const [exercises, submissions, config, topics] = await Promise.all([
      api.exercises.list(),
      api.submissions.list(),
      api.config.get(),
      api.topics.list(),
    ]);
    return {
      exercise: exercises.find((e) => e.id === id) || null,
      submissions: submissions.filter((s) => s.exerciseId === id && s.studentId === user.id),
      config,
      topics,
    };
  }, [id, user.id]);

  const [answers, setAnswers] = useState({});
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const exercise = data?.exercise;
  const config = data?.config;
  const previous = useMemo(() => {
    if (!data?.submissions?.length) return null;
    return [...data.submissions].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))[0];
  }, [data]);

  const answeredCount = exercise
    ? exercise.questions.filter((q) => String(answers[q.id] ?? '').trim() !== '').length
    : 0;
  const attempts = useMemo(() => {
    const ids = new Set((data?.submissions || []).map((s) => s.id));
    if (result?.submission) ids.add(result.submission.id);
    return ids.size;
  }, [data, result]);
  const maxAttempts = config?.maxAttempts || 3;

  function setAnswer(questionId, value) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setShowErrors(false);
  }

  function validate() {
    if (!exercise) return false;
    const missing = exercise.questions.filter((q) => String(answers[q.id] ?? '').trim() === '');
    if (missing.length) {
      setShowErrors(true);
      setError(`Bạn còn ${missing.length} câu chưa trả lời. Hãy hoàn thành đủ ${exercise.questions.length} câu trước khi nộp.`);
      return false;
    }
    setError('');
    return true;
  }

  function requestSubmit() {
    if (!validate()) return;
    if (attempts >= maxAttempts) {
      setError(`Bạn đã dùng hết ${maxAttempts} lượt làm bài cho bài tập này.`);
      return;
    }
    setConfirmOpen(true);
  }

  async function doSubmit() {
    setSubmitting(true);
    try {
      const response = await api.submissions.submit({
        exerciseId: exercise.id,
        studentId: user.id,
        answers,
      });
      setResult({ submission: response, auto: response.autoResult });
      setConfirmOpen(false);
      toast.success(`Đã nộp bài. Hệ thống tự chấm ${response.autoResult.score}/${response.autoResult.maxScore} điểm.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setConfirmOpen(false);
      setError(err.message || 'Không thể nộp bài.');
      toast.error(err.message || 'Không thể nộp bài.');
    } finally {
      setSubmitting(false);
    }
  }

  const submitted = result?.submission || null;

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/student/exercises" className="back-inline">
            <ArrowLeft size={15} /> Bài tập của tôi
          </Link>
          <span className="eyebrow" style={{ marginTop: '0.8rem' }}>Làm bài tập</span>
          <h1>{exercise ? exercise.title : 'Chi tiết bài tập'}</h1>
          {exercise ? (
            <p>{exercise.description}</p>
          ) : (
            <p>Đang tải nội dung bài tập…</p>
          )}
          {exercise ? (
            <div className="cluster" style={{ marginTop: '0.7rem' }}>
              <Badge tone="neutral">{exerciseTypeLabel[exercise.type]}</Badge>
              <Badge tone={exercise.difficulty === 'advanced' ? 'danger' : exercise.difficulty === 'intermediate' ? 'info' : 'success'}>
                {difficultyLabel[exercise.difficulty]}
              </Badge>
              <span className="tiny muted"><FileText size={13} /> {exercise.questions.length} câu · {exercise.maxScore} điểm</span>
              <span className="tiny muted"><Clock3 size={13} /> {dueLabel(exercise.dueDate)}</span>
            </div>
          ) : null}
        </div>
      </div>

      <AsyncState loading={loading} error={loadError} onRetry={reload} label="Đang tải bài tập…">
        {!exercise ? (
          <EmptyState
            icon={FileText}
            title="Không tìm thấy bài tập"
            text="Bài tập có thể đã bị lưu trữ hoặc không thuộc lớp của bạn."
            action={<Button variant="soft" to="/student/exercises">Về danh sách bài tập</Button>}
          />
        ) : exercise.classId && exercise.classId !== user.classId ? (
          <EmptyState
            icon={FileText}
            title="Bài tập không thuộc lớp của bạn"
            text="Bạn chỉ có thể làm các bài tập được giao cho lớp mình đang theo học."
            action={<Button variant="soft" to="/student/exercises">Về danh sách bài tập</Button>}
          />
        ) : (
          <div className="exam-layout">
            <div className="stack" style={{ gap: '1rem' }}>
              {submitted ? (
                <ResultPanel exercise={exercise} auto={result.auto} config={config} />
              ) : previous ? (
                <div className="alert alert--info">
                  <Info size={17} />
                  <span>
                    Bạn đã có {attempts} lượt nộp cho bài này
                    {previous.score != null
                      ? ` · lần gần nhất đạt ${num(previous.score)}/${exercise.maxScore} điểm`
                      : ' · bài gần nhất đang chờ giảng viên chấm'}.
                    {attempts < maxAttempts
                      ? ' Bạn vẫn có thể làm lại nếu muốn cải thiện điểm.'
                      : ' Bạn đã dùng hết số lượt cho phép.'}{' '}
                    <Link to={`/student/results/${previous.id}`} className="link-strong">Xem bài đã nộp</Link>
                  </span>
                </div>
              ) : null}

              {error && !confirmOpen ? (
                <div className="alert alert--danger" role="alert">{error}</div>
              ) : null}

              {exercise.questions.map((question, index) => {
                const per = result?.auto?.perQuestion?.find((p) => p.id === question.id);
                const showSolution = submitted && config?.showSolutionsAfterSubmit;
                const isMissing = showErrors && String(answers[question.id] ?? '').trim() === '';
                return (
                  <section
                    key={question.id}
                    id={`q-${question.id}`}
                    className={`question-card ${isMissing ? 'question-card--error' : ''}`}
                  >
                    <div className="question-card__head">
                      <span className="q-number">{index + 1}</span>
                      <p className="question-card__prompt" id={`prompt-${question.id}`}>{question.prompt}</p>
                      <span className="q-type">{question.type === 'mc' ? 'Trắc nghiệm' : 'Điền số'}</span>
                    </div>

                    {question.type === 'mc' ? (
                      <div className="options" role="radiogroup" aria-labelledby={`prompt-${question.id}`}>
                        {question.options.map((option, optionIndex) => {
                          const isCorrect = submitted && String(question.answer) === String(option);
                          const isChosen = String(answers[question.id] ?? '') === String(option);
                          const classes = [
                            'option',
                            submitted && isCorrect ? 'option--correct' : '',
                            submitted && isChosen && !isCorrect ? 'option--wrong' : '',
                            submitted && !isCorrect && !isChosen ? 'option--muted' : '',
                          ].filter(Boolean).join(' ');
                          return (
                            <label key={option} className={classes}>
                              <input
                                type="radio"
                                name={question.id}
                                value={option}
                                checked={answers[question.id] === option}
                                onChange={(e) => setAnswer(question.id, e.target.value)}
                                disabled={Boolean(submitted) || attempts >= maxAttempts}
                              />
                              <span className="option__key">{LETTERS[optionIndex]}</span>
                              <span>{option}</span>
                              {submitted && isChosen ? (
                                isCorrect ? (
                                  <CheckCircle2 size={16} style={{ marginLeft: 'auto', color: 'var(--success)' }} />
                                ) : (
                                  <XCircle size={16} style={{ marginLeft: 'auto', color: 'var(--danger)' }} />
                                )
                              ) : null}
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="answer-row">
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={answers[question.id] ?? ''}
                          onChange={(e) => setAnswer(question.id, e.target.value)}
                          placeholder="Nhập đáp án của bạn"
                          aria-labelledby={`prompt-${question.id}`}
                          disabled={Boolean(submitted) || attempts >= maxAttempts}
                        />
                        {question.unit ? <span className="answer-row__unit">{question.unit}</span> : null}
                      </div>
                    )}

                    {isMissing ? <span className="field__error">Câu này chưa được trả lời.</span> : null}

                    {submitted ? (
                      <div className={`question-feedback ${per?.correct ? 'question-feedback--correct' : 'question-feedback--wrong'}`}>
                        {per?.correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                        <div>
                          <strong>{per?.correct ? 'Chính xác' : 'Chưa chính xác'}{per ? ` · ${per.points}/${question.points} điểm` : ''}</strong>
                          <span className="small">
                            Đáp án đúng: <b>{String(question.answer)}{question.unit ? ` ${question.unit}` : ''}</b>
                            {!per?.correct && answers[question.id] ? ` · Bạn trả lời: ${answers[question.id]}` : ''}
                          </span>
                        </div>
                      </div>
                    ) : null}

                    {showSolution ? (
                      <div className="solution">
                        <span className="solution__label"><Lightbulb size={14} /> Lời giải từng bước</span>
                        <ol>
                          {question.solution.map((step, stepIndex) => (
                            <li key={stepIndex}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    ) : null}
                  </section>
                );
              })}

              {!submitted && config?.showSolutionsAfterSubmit === false ? (
                <div className="alert alert--info">
                  <Info size={17} />
                  <span>Lời giải sẽ được mở sau khi giảng viên cấu hình hiển thị hoặc chấm xong bài nộp.</span>
                </div>
              ) : null}
            </div>

            <aside className="exam-side">
              <Card className="card--pad" style={{ position: 'sticky', top: 'calc(var(--topbar-h) + 1rem)' }}>
                <CardHead title="Tiến độ làm bài" />
                <div className="exam-progress">
                  <div className="exam-progress__row">
                    <span>Đã trả lời</span>
                    <strong>{answeredCount}/{exercise.questions.length}</strong>
                  </div>
                  <div className="progress">
                    <div
                      className="progress__bar"
                      style={{ width: `${exercise.questions.length ? (answeredCount / exercise.questions.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
                <div className="q-nav">
                  {exercise.questions.map((question, index) => (
                    <a
                      key={question.id}
                      href={`#q-${question.id}`}
                      className={`q-nav__item ${
                        String(answers[question.id] ?? '').trim() !== '' ? 'is-answered' : ''
                      }`}
                      aria-label={`Câu ${index + 1}${String(answers[question.id] ?? '').trim() !== '' ? ' đã trả lời' : ' chưa trả lời'}`}
                    >
                      {index + 1}
                    </a>
                  ))}
                </div>
                <dl className="kv-list" style={{ marginTop: '0.8rem' }}>
                  <div><dt>Số lượt đã dùng</dt><dd>{attempts}/{maxAttempts}</dd></div>
                  <div><dt>Hạn nộp</dt><dd>{dueLabel(exercise.dueDate)}</dd></div>
                  <div><dt>Trạng thái</dt><dd><StatusBadge status={submitted ? 'pending' : previous ? previous.status : 'not_started'} /></dd></div>
                </dl>
                {submitted ? (
                  <div className="stack" style={{ gap: '0.5rem', marginTop: '0.9rem' }}>
                    <Button variant="primary" block to={`/student/results/${submitted.id}`} icon={ClipboardCheck}>
                      Xem bài đã nộp
                    </Button>
                    <Button variant="ghost" block to="/student/exercises">Về danh sách</Button>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    block
                    icon={Send}
                    onClick={requestSubmit}
                    disabled={attempts >= maxAttempts}
                    style={{ marginTop: '0.9rem' }}
                  >
                    {attempts >= maxAttempts ? 'Đã hết lượt nộp' : 'Nộp bài'}
                  </Button>
                )}
                <p className="tiny muted" style={{ marginTop: '0.6rem', textAlign: 'center' }}>
                  Nộp bài sẽ dùng 1 lượt. Hệ thống chấm tự động phần trắc nghiệm và số, sau đó chuyển giảng viên nhận xét.
                </p>
              </Card>
            </aside>
          </div>
        )}
      </AsyncState>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={doSubmit}
        busy={submitting}
        title="Nộp bài ngay bây giờ?"
        confirmLabel="Nộp bài"
        message={`Bạn đã trả lời ${answeredCount}/${exercise?.questions.length || 0} câu. Sau khi nộp, đáp án sẽ được khóa và dùng lượt thứ ${attempts + 1}/${maxAttempts}.`}
      />
    </>
  );
}

function ResultPanel({ exercise, auto, config }) {
  const tone = scoreTone(auto.score, auto.maxScore);
  const correctCount = auto.perQuestion.filter((q) => q.correct).length;
  return (
    <section className={`score-hero score-hero--${tone}`}>
      <div className="score-ring" style={{ '--pct': (auto.score / auto.maxScore) * 100 }} role="img" aria-label={`Điểm tự chấm ${auto.score} trên ${auto.maxScore}`}>
        <div className="score-ring__inner">
          <div className="score-ring__value">{num(auto.score)}</div>
          <div className="score-ring__label">/ {auto.maxScore} điểm</div>
        </div>
      </div>
      <div className="score-hero__body">
        <span className="eyebrow">Kết quả tự chấm</span>
        <h2>Đã nộp bài thành công</h2>
        <p>
          Đúng {correctCount}/{exercise.questions.length} câu. Bài nộp đang chờ giảng viên xác nhận điểm và
          gửi nhận xét chi tiết.
        </p>
        <div className="score-hero__chips">
          <Badge tone="success">{correctCount} câu đúng</Badge>
          <Badge tone="neutral">{exercise.questions.length - correctCount} câu sai</Badge>
          <Badge tone="warning">Chờ giảng viên chấm</Badge>
          {config?.showSolutionsAfterSubmit ? <Badge tone="info">Lời giải đã mở</Badge> : null}
        </div>
      </div>
    </section>
  );
}
