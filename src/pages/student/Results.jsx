import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ClipboardList, Clock3, Search, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead, Stat } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';
import { StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { fmtDateTime, num } from '../../utils/format.js';

export function Results() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => {
    const [submissions, exercises, topics] = await Promise.all([
      api.submissions.list(),
      api.exercises.list(),
      api.topics.list(),
    ]);
    return { submissions, exercises, topics };
  }, [user.id]);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const rows = useMemo(() => {
    if (!data) return [];
    return data.submissions
      .filter((s) => s.studentId === user.id)
      .map((submission) => {
        const exercise = data.exercises.find((e) => e.id === submission.exerciseId);
        return {
          ...submission,
          exerciseTitle: exercise?.title || 'Bài tập',
          maxScore: exercise?.maxScore || 10,
          topicId: exercise?.topicId,
          percent: exercise && submission.score != null
            ? Math.round((submission.score / exercise.maxScore) * 100)
            : null,
        };
      })
      .filter((submission) => {
        if (status !== 'all' && submission.status !== status) return false;
        if (search.trim() && !submission.exerciseTitle.toLowerCase().includes(search.trim().toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  }, [data, user.id, search, status]);

  const graded = useMemo(
    () => (data ? data.submissions.filter((s) => s.studentId === user.id && s.score != null) : []),
    [data, user.id]
  );
  const best = useMemo(() => {
    if (!graded.length) return null;
    return graded.reduce((top, item) => {
      const exercise = data.exercises.find((e) => e.id === item.exerciseId);
      const pct = exercise ? item.score / exercise.maxScore : 0;
      return pct > top.pct ? { pct, item } : top;
    }, { pct: -1, item: null }).item;
  }, [graded, data]);

  return (
    <>
      <PageHeader
        eyebrow="Học tập"
        title="Kết quả & phản hồi"
        sub="Mọi bài nộp được lưu lại. Bài đã chấm hiển thị điểm, nhận xét và rubric của giảng viên."
        actions={<Button variant="soft" to="/student/exercises" icon={ClipboardList}>Làm bài mới</Button>}
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải kết quả…">
        {data ? (
          <div className="stack" style={{ gap: '1.25rem' }}>
            <div className="stat-grid">
              <Stat
                label="Bài đã chấm"
                value={graded.length}
                meta={`${data.submissions.filter((s) => s.studentId === user.id).length} lượt nộp tổng cộng`}
                icon={Award}
              />
              <Stat
                label="Điểm cao nhất"
                value={best ? `${num(best.score)}/${data.exercises.find((e) => e.id === best.exerciseId)?.maxScore || 10}` : '—'}
                meta={best ? data.exercises.find((e) => e.id === best.exerciseId)?.title : 'Chưa có bài được chấm'}
                icon={Sparkles}
                iconTone="gold"
              />
              <Stat
                label="Chờ nhận xét"
                value={data.submissions.filter((s) => s.studentId === user.id && s.status === 'pending').length}
                meta="Điểm tự động đã có, chờ giảng viên xác nhận"
                icon={Clock3}
                iconTone="blue"
              />
            </div>

            <Card className="card--pad">
              <div className="toolbar">
                <div className="search-field">
                  <Search size={16} />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm bài đã nộp…"
                    aria-label="Tìm kết quả"
                  />
                </div>
                <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái">
                  <option value="all">Tất cả</option>
                  <option value="graded">Đã chấm</option>
                  <option value="pending">Chờ chấm</option>
                </Select>
                <span className="toolbar__count">{rows.length} kết quả</span>
              </div>

              {rows.length ? (
                <div className="result-list" style={{ marginTop: '0.8rem' }}>
                  {rows.map((item) => (
                    <Link key={item.id} to={`/student/results/${item.id}`} className="result-row">
                      <span className={`result-row__score ${item.score != null ? 'is-graded' : 'is-pending'}`}>
                        {item.score != null ? (
                          <>
                            <strong>{num(item.score)}</strong>
                            <small>/{item.maxScore}</small>
                          </>
                        ) : (
                          <span>chờ</span>
                        )}
                      </span>
                      <span className="result-row__body">
                        <span className="result-row__title">{item.exerciseTitle}</span>
                        <span className="result-row__meta">
                          Nộp {fmtDateTime(item.submittedAt)}
                          {item.gradedAt ? ` · Chấm ${fmtDateTime(item.gradedAt)}` : ''}
                          {item.percent != null ? ` · ${item.percent}%` : ''}
                        </span>
                      </span>
                      <span className="result-row__right">
                        <StatusBadge status={item.status} />
                        <span className="small link-strong">Chi tiết</span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={ClipboardList}
                  title="Chưa có kết quả phù hợp"
                  text="Bạn chưa nộp bài nào hoặc bộ lọc không khớp. Hãy làm bài tập đầu tiên."
                  action={<Button size="sm" variant="primary" to="/student/exercises">Xem bài tập</Button>}
                />
              )}
            </Card>
          </div>
        ) : null}
      </AsyncState>
    </>
  );
}
