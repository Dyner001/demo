import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Lightbulb,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { autoGrade, checkAnswer } from '../../utils/economics.js';
import { fmtDateTime, num } from '../../utils/format.js';

export function ResultDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => {
    const [submissions, exercises, users, config] = await Promise.all([
      api.submissions.list(),
      api.exercises.list(),
      api.users.list(),
      api.config.get(),
    ]);
    const submission = submissions.find((s) => s.id === id) || null;
    return {
      submission,
      exercise: submission ? exercises.find((e) => e.id === submission.exerciseId) : null,
      grader: submission?.gradedBy ? users.find((u) => u.id === submission.gradedBy) : null,
      config,
    };
  }, [id]);

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/student/results" className="back-inline">
            <ArrowLeft size={15} /> Kết quả & phản hồi
          </Link>
          <span className="eyebrow" style={{ marginTop: '0.8rem' }}>Chi tiết bài nộp</span>
          <h1>{data?.exercise ? data.exercise.title : 'Kết quả bài tập'}</h1>
          {data?.submission ? (
            <p>Nộp lúc {fmtDateTime(data.submission.submittedAt)} · {data.exercise ? `${data.exercise.questions.length} câu · tối đa ${data.exercise.maxScore} điểm` : ''}</p>
          ) : null}
        </div>
      </div>

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải kết quả…">
        {!data?.submission ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Không tìm thấy bài nộp"
            text="Bài nộp có thể đã bị xóa hoặc không thuộc tài khoản của bạn."
            action={<Button variant="soft" to="/student/results">Về danh sách kết quả</Button>}
          />
        ) : data.submission.studentId !== user.id ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Bạn không thể xem bài nộp này"
            text="Chỉ sinh viên sở hữu bài nộp mới xem được chi tiết và phản hồi."
            action={<Button variant="soft" to="/student/results">Về danh sách kết quả</Button>}
          />
        ) : (
          <ResultBody {...data} />
        )}
      </AsyncState>
    </>
  );
}

function ResultBody({ submission, exercise, grader, config }) {
  if (!exercise) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Bài tập gốc không còn tồn tại"
        text="Bài nộp được lưu nhưng nội dung bài tập đã bị gỡ khỏi hệ thống."
      />
    );
  }
  const auto = autoGrade(exercise, submission.answers);
  const graded = submission.status === 'graded';
  const shownScore = graded ? submission.score : auto.score;
  const pct = (shownScore / exercise.maxScore) * 100;
  const canSeeSolutions = config.showSolutionsAfterSubmit || graded;

  return (
    <div className="stack" style={{ gap: '1.25rem' }}>
      <section className={`score-hero ${graded ? '' : 'score-hero--pending'}`}>
        <div className="score-ring" style={{ '--pct': pct }} role="img" aria-label={`Điểm ${shownScore} trên ${exercise.maxScore}`}>
          <div className="score-ring__inner">
            <div className="score-ring__value">{num(shownScore)}</div>
            <div className="score-ring__label">/ {exercise.maxScore}</div>
          </div>
        </div>
        <div className="score-hero__body">
          <div className="cluster" style={{ gap: '0.5rem' }}>
            <span className="eyebrow" style={{ margin: 0 }}>{graded ? 'Điểm chính thức' : 'Điểm tự động'}</span>
            <StatusBadge status={submission.status} />
          </div>
          <h2>{graded ? 'Bài đã được giảng viên chấm' : 'Đang chờ giảng viên nhận xét'}</h2>
          <p>
            {graded
              ? `Giảng viên đã xác nhận điểm và để lại nhận xét. Điểm tự động trước đó là ${num(auto.score)}/${exercise.maxScore}.`
              : `Hệ thống tự chấm ${num(auto.score)}/${exercise.maxScore}. Điểm có thể điều chỉnh sau khi giảng viên xem phần trình bày.`}
          </p>
          <div className="score-hero__chips">
            <Badge tone="neutral">{auto.perQuestion.filter((q) => q.correct).length}/{exercise.questions.length} câu tự động đúng</Badge>
            {graded && submission.score !== auto.score ? (
              <Badge tone="warning">Điều chỉnh {num(submission.score - auto.score)} điểm so với tự động</Badge>
            ) : null}
            {graded ? <Badge tone="success">Đã có nhận xét</Badge> : <Badge tone="warning">Chờ chấm</Badge>}
          </div>
        </div>
      </section>

      <div className="grade-layout" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) minmax(260px, 1fr)' }}>
        <div className="stack" style={{ gap: '0.9rem' }}>
          {exercise.questions.map((question, index) => {
            const given = submission.answers?.[question.id];
            const result = checkAnswer(question, given);
            const per = auto.perQuestion.find((p) => p.id === question.id);
            return (
              <Card key={question.id} className="card--pad" style={{ padding: '1.1rem' }}>
                <div className="answer-review">
                  <div className="answer-review__head">
                    <span className="q-number">{index + 1}</span>
                    <p className="answer-review__prompt">{question.prompt}</p>
                    <span className={`answer-pill ${result.correct ? 'answer-pill--ok' : 'answer-pill--no'}`}>
                      {result.correct ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                      {per ? `${per.points}/${question.points} đ` : '—'}
                    </span>
                  </div>
                  <div className="answer-review__given">
                    <span>Bạn trả lời</span>
                    <strong>{given != null && String(given) !== '' ? String(given) : 'Bỏ trống'}{question.unit ? ` ${question.unit}` : ''}</strong>
                  </div>
                  <div className="answer-review__given">
                    <span>Đáp án đúng</span>
                    <strong>{String(question.answer)}{question.unit ? ` ${question.unit}` : ''}</strong>
                  </div>
                  {canSeeSolutions && question.solution?.length ? (
                    <div className="solution" style={{ marginTop: '0.8rem' }}>
                      <span className="solution__label"><Lightbulb size={14} /> Lời giải từng bước</span>
                      <ol>
                        {question.solution.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  ) : null}
                </div>
              </Card>
            );
          })}
          {!canSeeSolutions ? (
            <div className="alert alert--info">
              <Lightbulb size={17} />
              <span>Lời giải chi tiết sẽ mở sau khi giảng viên chấm xong bài này.</span>
            </div>
          ) : null}
        </div>

        <div className="stack" style={{ gap: '1rem' }}>
          <Card className="card--pad">
            <CardHead title="Nhận xét của giảng viên" icon={MessageSquare} />
            {graded && submission.feedback ? (
              <div className="feedback-card">
                <div className="feedback-card__head">
                  <Avatar name={grader?.name || 'Giảng viên'} color={grader?.color || 'c2'} />
                  <div>
                    <strong>{grader?.name || 'Giảng viên'}</strong>
                    <span className="tiny muted">{fmtDateTime(submission.gradedAt)}</span>
                  </div>
                </div>
                <p style={{ fontSize: '0.85rem', lineHeight: 1.75, color: 'var(--ink-2)' }}>{submission.feedback}</p>
              </div>
            ) : (
              <div className="empty empty--compact">
                <span className="empty__icon"><Clock3 /></span>
                <span className="empty__title">Chưa có nhận xét</span>
                <p className="empty__text">Giảng viên sẽ gửi phản hồi sau khi chấm bài. Bạn sẽ nhận thông báo trong ứng dụng.</p>
              </div>
            )}
          </Card>

          {submission.criteria?.length ? (
            <Card className="card--pad">
              <CardHead title="Rubric chấm điểm" icon={Award} sub="Thang điểm giảng viên sử dụng cho bài này." />
              <div className="rubric-list">
                {submission.criteria.map((criterion) => (
                  <div key={criterion.name} className="rubric-row">
                    <div className="between">
                      <span className="small">{criterion.name}</span>
                      <strong className="tiny">{num(criterion.score)}/{criterion.max}</strong>
                    </div>
                    <div className="progress">
                      <div className="progress__bar" style={{ width: `${(criterion.score / criterion.max) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="between" style={{ marginTop: '0.8rem', paddingTop: '0.8rem', borderTop: '1px solid var(--line)' }}>
                <span className="small">Tổng điểm</span>
                <strong>{num(submission.score)}/{exercise.maxScore}</strong>
              </div>
            </Card>
          ) : null}

          <Card className="card--pad">
            <CardHead title="Thông tin bài nộp" />
            <dl className="kv-list">
              <div><dt>Mã bài nộp</dt><dd><code>{submission.id}</code></dd></div>
              <div><dt>Thời điểm nộp</dt><dd>{fmtDateTime(submission.submittedAt)}</dd></div>
              <div><dt>Điểm tự động</dt><dd>{num(auto.score)}/{exercise.maxScore}</dd></div>
              <div><dt>Trạng thái</dt><dd><StatusBadge status={submission.status} /></dd></div>
            </dl>
            <Button variant="soft" block to="/student/exercises" style={{ marginTop: '0.9rem' }} icon={ClipboardCheck}>
              Làm bài tập khác
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
