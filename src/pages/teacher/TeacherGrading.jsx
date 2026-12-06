import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Clock3, PenLine, Search } from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, Stat } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { num, timeAgo } from '../../utils/format.js';

export function TeacherGrading() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => {
    const [submissions, exercises, users, classes] = await Promise.all([
      api.submissions.list(),
      api.exercises.list(),
      api.users.list(),
      api.classes.list(),
    ]);
    return { submissions, exercises, users, classes };
  }, [user.id]);

  const [status, setStatus] = useState('pending');
  const [classId, setClassId] = useState('all');
  const [search, setSearch] = useState('');

  const myClasses = useMemo(
    () => (data ? data.classes.filter((c) => c.teacherId === user.id) : []),
    [data, user.id]
  );
  const myClassIds = myClasses.map((c) => c.id);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.submissions
      .filter((s) => myClassIds.includes(s.classId))
      .map((submission) => {
        const exercise = data.exercises.find((e) => e.id === submission.exerciseId);
        const student = data.users.find((u) => u.id === submission.studentId);
        const classItem = data.classes.find((c) => c.id === submission.classId);
        return {
          ...submission,
          exerciseTitle: exercise?.title || 'Bài tập',
          maxScore: exercise?.maxScore || 10,
          studentName: student?.name || 'Sinh viên',
          studentCode: student?.code || '',
          studentColor: student?.color || 'c1',
          className: classItem?.code || '',
        };
      })
      .filter((submission) => {
        if (status !== 'all' && submission.status !== status) return false;
        if (classId !== 'all' && submission.classId !== classId) return false;
        if (search.trim()) {
          const haystack = `${submission.studentName} ${submission.studentCode} ${submission.exerciseTitle}`.toLowerCase();
          if (!haystack.includes(search.trim().toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  }, [data, myClassIds, status, classId, search]);

  const pendingCount = useMemo(
    () => (data ? data.submissions.filter((s) => myClassIds.includes(s.classId) && s.status === 'pending').length : 0),
    [data, myClassIds]
  );
  const gradedCount = useMemo(
    () => (data ? data.submissions.filter((s) => myClassIds.includes(s.classId) && s.status === 'graded').length : 0),
    [data, myClassIds]
  );

  return (
    <>
      <PageHeader
        eyebrow="Giảng dạy"
        title="Chấm bài & phản hồi"
        sub="Xem bài nộp, xác nhận điểm tự động và gửi nhận xét theo rubric cho từng sinh viên."
        actions={<Button variant="soft" to="/teacher" icon={ClipboardCheck}>Về bảng điều khiển</Button>}
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải danh sách bài nộp…">
        {data ? (
          <div className="stack" style={{ gap: '1.25rem' }}>
            <div className="stat-grid">
              <Stat label="Chờ chấm" value={pendingCount} meta="Cần phản hồi" icon={Clock3} iconTone={pendingCount ? 'gold' : ''} />
              <Stat label="Đã chấm" value={gradedCount} meta="Điểm đã công bố cho sinh viên" icon={CheckCircle2} />
              <Stat label="Lớp phụ trách" value={myClasses.length} meta={myClasses.map((c) => c.code).join(', ') || '—'} icon={ClipboardCheck} />
            </div>

            <Card className="card--pad">
              <div className="toolbar">
                <div className="search-field">
                  <Search size={16} />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm sinh viên hoặc bài tập…"
                    aria-label="Tìm bài nộp"
                  />
                </div>
                <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái">
                  <option value="pending">Chờ chấm</option>
                  <option value="graded">Đã chấm</option>
                  <option value="all">Tất cả</option>
                </Select>
                <Select value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Lọc lớp">
                  <option value="all">Tất cả lớp</option>
                  {myClasses.map((item) => (
                    <option key={item.id} value={item.id}>{item.code}</option>
                  ))}
                </Select>
                <span className="toolbar__count">{rows.length} bài nộp</span>
              </div>

              {rows.length ? (
                <div className="grading-list" style={{ marginTop: '1rem' }}>
                  {rows.map((submission) => (
                    <div key={submission.id} className="grading-row">
                      <Avatar name={submission.studentName} color={submission.studentColor} />
                      <div className="grading-row__body">
                        <div className="cluster" style={{ gap: '0.5rem' }}>
                          <strong className="small">{submission.studentName}</strong>
                          <span className="tiny muted">{submission.studentCode} · {submission.className}</span>
                          <StatusBadge status={submission.status} />
                        </div>
                        <span className="small" style={{ color: 'var(--ink-2)' }}>{submission.exerciseTitle}</span>
                        <span className="tiny muted">
                          Nộp {timeAgo(submission.submittedAt)} · Tự chấm {num(submission.autoScore)}/{submission.maxScore}
                          {submission.score != null ? ` · Đã cho ${num(submission.score)}/${submission.maxScore}` : ''}
                        </span>
                      </div>
                      <div className="grading-row__right">
                        {submission.status === 'pending' ? (
                          <Button size="sm" variant="primary" to={`/teacher/grading/${submission.id}`} icon={PenLine}>
                            Chấm bài
                          </Button>
                        ) : (
                          <div className="stack" style={{ gap: '0.2rem', alignItems: 'flex-end' }}>
                            <Badge tone="success">{num(submission.score)}/{submission.maxScore}</Badge>
                            <Link to={`/teacher/grading/${submission.id}`} className="small link-strong">Xem / sửa nhận xét</Link>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={ClipboardCheck}
                  title={status === 'pending' ? 'Không còn bài chờ chấm' : 'Không có bài phù hợp'}
                  text={status === 'pending' ? 'Bạn đã xử lý hết bài nộp. Bài mới sẽ xuất hiện khi sinh viên nộp.' : 'Thử đổi bộ lọc hoặc từ khóa tìm kiếm.'}
                />
              )}
            </Card>
          </div>
        ) : null}
      </AsyncState>
    </>
  );
}
