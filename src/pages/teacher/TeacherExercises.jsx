import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bot,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  FileText,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Select, Textarea } from '../../components/ui/Field.jsx';
import { Badge, StatusBadge } from '../../components/ui/Badge.jsx';
import { AsyncState, EmptyState } from '../../components/ui/Feedback.jsx';
import { Modal, ConfirmDialog } from '../../components/ui/Modal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { DEFAULT_PARAMS, marketBase } from '../../utils/economics.js';
import {
  difficultyLabel,
  dueLabel,
  exerciseTypeLabel,
  fmtDate,
  num,
} from '../../utils/format.js';

const EMPTY_QUESTION = () => ({
  key: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  id: '',
  type: 'mc',
  prompt: '',
  options: ['', '', '', ''],
  answer: '',
  tolerance: '0.01',
  unit: '',
  points: '2',
  solution: '',
});

const EMPTY_EXERCISE = () => ({
  title: '',
  topicId: '',
  type: 'practice',
  difficulty: 'basic',
  description: '',
  dueDate: '',
  classId: '',
  status: 'draft',
  questions: [EMPTY_QUESTION()],
});

const EMPTY_EXAM = () => ({
  title: '',
  description: '',
  exerciseIds: [],
  duration: '45',
  dueDate: '',
  classId: '',
  status: 'draft',
});

function toDateInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function fromDateInput(value) {
  if (!value) return null;
  return new Date(`${value}T23:59:00+07:00`).toISOString();
}

export function TeacherExercises() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [exercises, examSets, topics, classes] = await Promise.all([
      api.exercises.list(),
      api.examSets.list(),
      api.topics.list(),
      api.classes.list(),
    ]);
    return { exercises, examSets, topics, classes };
  }, []);

  const [tab, setTab] = useState('exercises');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [exerciseModal, setExerciseModal] = useState(null);
  const [exerciseForm, setExerciseForm] = useState(EMPTY_EXERCISE);
  const [examModal, setExamModal] = useState(null);
  const [examForm, setExamForm] = useState(EMPTY_EXAM);
  const [suggestion, setSuggestion] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredExercises = useMemo(() => {
    if (!data) return [];
    return data.exercises
      .filter((exercise) => {
        if (status !== 'all' && exercise.status !== status) return false;
        if (search.trim() && !exercise.title.toLowerCase().includes(search.trim().toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [data, search, status]);

  const filteredExams = useMemo(() => {
    if (!data) return [];
    return data.examSets
      .filter((exam) => {
        if (status !== 'all' && exam.status !== status) return false;
        if (search.trim() && !exam.title.toLowerCase().includes(search.trim().toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [data, search, status]);

  function openCreateExercise() {
    setExerciseForm(EMPTY_EXERCISE());
    setSuggestion(null);
    setFormError('');
    setExerciseModal({ mode: 'create' });
  }

  function openEditExercise(exercise) {
    setExerciseForm({
      title: exercise.title,
      topicId: exercise.topicId || '',
      type: exercise.type,
      difficulty: exercise.difficulty,
      description: exercise.description,
      dueDate: toDateInput(exercise.dueDate),
      classId: exercise.classId || '',
      status: exercise.status,
      questions: exercise.questions.map((q) => ({
        key: q.id,
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        options: q.type === 'mc' ? [...q.options, '', '', '', ''].slice(0, Math.max(4, q.options.length)) : ['', '', '', ''],
        answer: String(q.answer),
        tolerance: String(q.tolerance ?? '0.01'),
        unit: q.unit || '',
        points: String(q.points),
        solution: (q.solution || []).join('\n'),
      })),
    });
    setSuggestion(null);
    setFormError('');
    setExerciseModal({ mode: 'edit', exercise });
  }

  function updateQuestion(index, patch) {
    setExerciseForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) => (i === index ? { ...q, ...patch } : q)),
    }));
  }

  function addQuestion(type = 'mc') {
    setExerciseForm((f) => ({
      ...f,
      questions: [...f.questions, { ...EMPTY_QUESTION(), type }],
    }));
  }

  function removeQuestion(index) {
    setExerciseForm((f) => ({ ...f, questions: f.questions.filter((_, i) => i !== index) }));
  }

  function buildQuestionsForSave() {
    return exerciseForm.questions.map((q, index) => {
      const solution = q.solution.split('\n').map((line) => line.trim()).filter(Boolean);
      const base = {
        id: q.id || undefined,
        type: q.type,
        prompt: q.prompt.trim(),
        points: Number(q.points),
        solution,
      };
      if (q.type === 'mc') {
        return { ...base, options: q.options.map((o) => o.trim()).filter(Boolean), answer: q.answer };
      }
      return {
        ...base,
        answer: Number(String(q.answer).replace(',', '.')),
        tolerance: Number(String(q.tolerance).replace(',', '.')) || 0.01,
        unit: q.unit.trim(),
      };
    });
  }

  function validateExercise() {
    if (exerciseForm.title.trim().length < 4) return 'Tên bài tập cần ít nhất 4 ký tự.';
    if (!exerciseForm.questions.length) return 'Bài tập cần ít nhất một câu hỏi.';
    for (let i = 0; i < exerciseForm.questions.length; i += 1) {
      const q = exerciseForm.questions[i];
      if (!q.prompt.trim()) return `Câu ${i + 1} chưa có đề bài.`;
      if (!(Number(q.points) > 0)) return `Câu ${i + 1} cần điểm lớn hơn 0.`;
      if (q.type === 'mc') {
        const options = q.options.filter((o) => o.trim());
        if (options.length < 2) return `Câu ${i + 1} cần ít nhất 2 lựa chọn.`;
        if (!q.answer || !options.includes(q.answer.trim())) return `Câu ${i + 1} chưa chọn đáp án đúng hợp lệ.`;
      } else if (!Number.isFinite(Number(String(q.answer).replace(',', '.')))) {
        return `Câu ${i + 1} cần đáp án là một con số.`;
      }
    }
    return '';
  }

  async function saveExercise(event) {
    event?.preventDefault();
    const message = validateExercise();
    if (message) {
      setFormError(message);
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        title: exerciseForm.title,
        topicId: exerciseForm.topicId || null,
        type: exerciseForm.type,
        difficulty: exerciseForm.difficulty,
        description: exerciseForm.description,
        dueDate: fromDateInput(exerciseForm.dueDate),
        classId: exerciseForm.classId || null,
        status: exerciseForm.status,
        questions: buildQuestionsForSave(),
      };
      if (exerciseModal.mode === 'create') {
        await api.exercises.create(payload, user.id);
        toast.success('Đã tạo bài tập mới.');
      } else {
        await api.exercises.update(exerciseModal.exercise.id, payload, user.id);
        toast.success('Đã cập nhật bài tập.');
      }
      setExerciseModal(null);
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu bài tập.');
    } finally {
      setSaving(false);
    }
  }

  function generateDraft() {
    const market = marketBase(DEFAULT_PARAMS);
    const stamp = Date.now();
    const questions = [
      {
        ...EMPTY_QUESTION(),
        id: '',
        key: `ai-${stamp}-1`,
        type: 'mc',
        prompt: `Cho Qd = ${DEFAULT_PARAMS.dIntercept} − ${DEFAULT_PARAMS.dSlope}P và Qs = ${DEFAULT_PARAMS.sIntercept} + ${DEFAULT_PARAMS.sSlope}P. Giá cân bằng P* là bao nhiêu?`,
        options: [String(market.P), String(market.P + 5), String(market.P - 5), String(market.P + 10)],
        answer: String(market.P),
        points: '3',
        solution: `Giải Qd = Qs để tìm P* = ${market.P}.`,
      },
      {
        ...EMPTY_QUESTION(),
        id: '',
        key: `ai-${stamp}-2`,
        type: 'numeric',
        prompt: 'Với giá cân bằng vừa tìm được, sản lượng cân bằng Q* bằng bao nhiêu?',
        answer: String(market.Q),
        tolerance: '0.5',
        unit: 'sản phẩm',
        points: '4',
        solution: `Thay P* vào hàm cung: Q* = ${market.Q}.`,
      },
      {
        ...EMPTY_QUESTION(),
        id: '',
        key: `ai-${stamp}-3`,
        type: 'numeric',
        prompt: 'Tính độ co giãn của cầu theo giá tại điểm cân bằng (Ed).',
        answer: String(market.ed),
        tolerance: '0.05',
        unit: 'hệ số',
        points: '3',
        solution: `Ed = b × P*/Q* với dấu âm: ${market.ed}.`,
      },
    ];
    setSuggestion({ questions });
  }

  function applySuggestion() {
    if (!suggestion) return;
    setExerciseForm((f) => ({ ...f, questions: suggestion.questions }));
    setSuggestion(null);
    toast.success('Đã chèn bản nháp vào biểu mẫu. Hãy rà soát và chỉnh sửa trước khi lưu.');
  }

  function openCreateExam() {
    setExamForm(EMPTY_EXAM());
    setFormError('');
    setExamModal({ mode: 'create' });
  }

  function openEditExam(exam) {
    setExamForm({
      title: exam.title,
      description: exam.description,
      exerciseIds: [...exam.exerciseIds],
      duration: String(exam.duration),
      dueDate: toDateInput(exam.dueDate),
      classId: exam.classId || '',
      status: exam.status,
    });
    setFormError('');
    setExamModal({ mode: 'edit', exam });
  }

  function toggleExamExercise(id) {
    setExamForm((f) => ({
      ...f,
      exerciseIds: f.exerciseIds.includes(id)
        ? f.exerciseIds.filter((item) => item !== id)
        : [...f.exerciseIds, id],
    }));
  }

  async function saveExam(event) {
    event?.preventDefault();
    if (examForm.title.trim().length < 4) {
      setFormError('Tên đề cần ít nhất 4 ký tự.');
      return;
    }
    if (!examForm.exerciseIds.length) {
      setFormError('Đề kiểm tra cần ít nhất một bài tập.');
      return;
    }
    if (!(Number(examForm.duration) > 0)) {
      setFormError('Thời lượng phải lớn hơn 0 phút.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        title: examForm.title,
        description: examForm.description,
        exerciseIds: examForm.exerciseIds,
        duration: Number(examForm.duration),
        dueDate: fromDateInput(examForm.dueDate),
        classId: examForm.classId || null,
        status: examForm.status,
      };
      if (examModal.mode === 'create') {
        await api.examSets.create(payload, user.id);
        toast.success('Đã tạo đề kiểm tra.');
      } else {
        await api.examSets.update(examModal.exam.id, payload, user.id);
        toast.success('Đã cập nhật đề kiểm tra.');
      }
      setExamModal(null);
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu đề kiểm tra.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item, kind) {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      if (kind === 'exercise') await api.exercises.update(item.id, { status: nextStatus }, user.id);
      else await api.examSets.update(item.id, { status: nextStatus }, user.id);
      toast.success(nextStatus === 'published' ? 'Đã phát hành cho sinh viên.' : 'Đã chuyển về bản nháp.');
      await reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function archiveItem(item, kind) {
    try {
      if (kind === 'exercise') await api.exercises.update(item.id, { status: 'archived' }, user.id);
      else await api.examSets.update(item.id, { status: 'archived' }, user.id);
      toast.success('Đã lưu trữ. Bạn có thể khôi phục về bản nháp bất cứ lúc nào.');
      await reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function restoreItem(item, kind) {
    try {
      if (kind === 'exercise') await api.exercises.update(item.id, { status: 'draft' }, user.id);
      else await api.examSets.update(item.id, { status: 'draft' }, user.id);
      toast.success('Đã khôi phục về bản nháp.');
      await reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'exercise') await api.exercises.remove(deleteTarget.item.id);
      else await api.examSets.remove(deleteTarget.item.id);
      toast.success('Đã xóa.');
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      toast.error(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Giảng dạy"
        title="Bài tập & đề kiểm tra"
        sub="Soạn câu hỏi, đáp án, lời giải và tổ chức thành đề kiểm tra có thời lượng."
        actions={
          <div className="cluster">
            <div className="segmented" role="tablist" aria-label="Loại nội dung">
              <button type="button" role="tab" aria-selected={tab === 'exercises'} className={tab === 'exercises' ? 'is-active' : ''} onClick={() => { setTab('exercises'); setStatus('all'); setSearch(''); }}>
                <FileText size={14} /> Bài tập
              </button>
              <button type="button" role="tab" aria-selected={tab === 'exams'} className={tab === 'exams' ? 'is-active' : ''} onClick={() => { setTab('exams'); setStatus('all'); setSearch(''); }}>
                <ClipboardList size={14} /> Đề kiểm tra
              </button>
            </div>
            <Button variant="primary" icon={Plus} onClick={tab === 'exams' ? openCreateExam : openCreateExercise}>
              {tab === 'exams' ? 'Tạo đề' : 'Tạo bài tập'}
            </Button>
          </div>
        }
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải ngân hàng bài tập…">
        {data ? (
          <Card className="card--pad">
            <div className="toolbar">
              <div className="search-field">
                <Search size={16} />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tab === 'exams' ? 'Tìm đề kiểm tra…' : 'Tìm bài tập…'}
                  aria-label="Tìm nội dung"
                />
              </div>
              <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái">
                <option value="all">Mọi trạng thái</option>
                <option value="published">Đã phát hành</option>
                <option value="draft">Bản nháp</option>
                <option value="archived">Đã lưu trữ</option>
              </Select>
              <span className="toolbar__count">
                {tab === 'exams' ? filteredExams.length : filteredExercises.length} mục
              </span>
            </div>

            {tab === 'exercises' ? (
              filteredExercises.length ? (
                <div className="table-wrap" style={{ marginTop: '1rem' }}>
                  <table className="table">
                    <caption className="sr-only">Danh sách bài tập do giảng viên quản lý</caption>
                    <thead>
                      <tr>
                        <th scope="col">Bài tập</th>
                        <th scope="col">Chủ đề</th>
                        <th scope="col">Trạng thái</th>
                        <th scope="col">Hạn nộp</th>
                        <th scope="col">Câu / Điểm</th>
                        <th scope="col">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredExercises.map((exercise) => (
                        <tr key={exercise.id}>
                          <td>
                            <div className="stack" style={{ gap: '0.15rem' }}>
                              <strong style={{ fontSize: '0.86rem' }}>{exercise.title}</strong>
                              <span className="tiny muted">{exerciseTypeLabel[exercise.type]} · {difficultyLabel[exercise.difficulty]}</span>
                            </div>
                          </td>
                          <td className="small">{data.topics.find((t) => t.id === exercise.topicId)?.code || '—'}</td>
                          <td><StatusBadge status={exercise.status} /></td>
                          <td className="small">{exercise.dueDate ? fmtDate(exercise.dueDate) : '—'}<br /><span className="tiny muted">{dueLabel(exercise.dueDate)}</span></td>
                          <td className="small">{exercise.questions.length} câu · {exercise.maxScore} đ</td>
                          <td>
                            <div className="cluster" style={{ gap: '0.2rem' }}>
                              <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEditExercise(exercise)} aria-label={`Sửa ${exercise.title}`} />
                              {exercise.status === 'archived' ? (
                                <Button size="sm" variant="ghost" icon={ArchiveRestore} onClick={() => restoreItem(exercise, 'exercise')} aria-label="Khôi phục" />
                              ) : (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={Send}
                                    onClick={() => toggleStatus(exercise, 'exercise')}
                                    aria-label={exercise.status === 'published' ? 'Chuyển về nháp' : 'Phát hành'}
                                  />
                                  <Button size="sm" variant="ghost" icon={Archive} onClick={() => archiveItem(exercise, 'exercise')} aria-label="Lưu trữ" />
                                </>
                              )}
                              <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDeleteTarget({ kind: 'exercise', item: exercise })} aria-label="Xóa" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState icon={FileText} title="Không có bài tập phù hợp" text="Đổi bộ lọc hoặc tạo bài tập mới." action={<Button size="sm" variant="soft" onClick={openCreateExercise}>Tạo bài tập</Button>} />
              )
            ) : filteredExams.length ? (
              <div className="exam-admin-list" style={{ marginTop: '1rem' }}>
                {filteredExams.map((exam) => (
                  <div key={exam.id} className="exam-admin">
                    <div className="exam-admin__body">
                      <div className="cluster" style={{ gap: '0.45rem' }}>
                        <strong>{exam.title}</strong>
                        <StatusBadge status={exam.status} />
                        <Badge tone="gold">{exam.duration} phút</Badge>
                      </div>
                      <p className="small muted">{exam.description || 'Chưa có mô tả.'}</p>
                      <div className="cluster tiny muted" style={{ gap: '0.8rem', marginTop: '0.3rem' }}>
                        <span>{exam.exerciseIds.length} bài</span>
                        <span>{data.classes.find((c) => c.id === exam.classId)?.code || 'Mọi lớp'}</span>
                        <span>{exam.dueDate ? `Hạn ${fmtDate(exam.dueDate)}` : 'Không đặt hạn'}</span>
                      </div>
                    </div>
                    <div className="cluster" style={{ gap: '0.2rem' }}>
                      <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEditExam(exam)} aria-label={`Sửa ${exam.title}`} />
                      {exam.status === 'archived' ? (
                        <Button size="sm" variant="ghost" icon={ArchiveRestore} onClick={() => restoreItem(exam, 'exam')} aria-label="Khôi phục" />
                      ) : (
                        <>
                          <Button size="sm" variant="ghost" icon={Send} onClick={() => toggleStatus(exam, 'exam')} aria-label={exam.status === 'published' ? 'Chuyển về nháp' : 'Phát hành'} />
                          <Button size="sm" variant="ghost" icon={Archive} onClick={() => archiveItem(exam, 'exam')} aria-label="Lưu trữ" />
                        </>
                      )}
                      <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDeleteTarget({ kind: 'exam', item: exam })} aria-label="Xóa" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={ClipboardList} title="Chưa có đề kiểm tra" text="Tạo đề từ các bài tập đã soạn và đặt thời lượng làm bài." action={<Button size="sm" variant="soft" onClick={openCreateExam}>Tạo đề</Button>} />
            )}
          </Card>
        ) : null}
      </AsyncState>

      <Modal
        open={Boolean(exerciseModal)}
        onClose={() => setExerciseModal(null)}
        title={exerciseModal?.mode === 'edit' ? 'Sửa bài tập' : 'Tạo bài tập mới'}
        sub="Câu hỏi trắc nghiệm và điền số được tự động chấm theo đáp án."
        size="wide"
        footer={
          <>
            <Button variant="ghost" onClick={() => setExerciseModal(null)}>Hủy</Button>
            <Button variant="primary" icon={CheckCircle2} loading={saving} onClick={saveExercise}>
              {exerciseModal?.mode === 'edit' ? 'Lưu thay đổi' : 'Tạo bài tập'}
            </Button>
          </>
        }
      >
        <form onSubmit={saveExercise} className="stack" style={{ gap: '1rem' }}>
          {formError ? <div className="alert alert--danger">{formError}</div> : null}
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Tên bài tập" required>
              <Input value={exerciseForm.title} onChange={(e) => setExerciseForm((f) => ({ ...f, title: e.target.value }))} placeholder="Ví dụ: Cân bằng thị trường gạo" />
            </Field>
            <Field label="Chủ đề">
              <Select value={exerciseForm.topicId} onChange={(e) => setExerciseForm((f) => ({ ...f, topicId: e.target.value }))}>
                <option value="">— Chọn chủ đề —</option>
                {data?.topics.filter((t) => t.status !== 'archived').map((topic) => (
                  <option key={topic.id} value={topic.id}>{topic.code} · {topic.title}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-3" style={{ gap: '0.8rem' }}>
            <Field label="Loại">
              <Select value={exerciseForm.type} onChange={(e) => setExerciseForm((f) => ({ ...f, type: e.target.value }))}>
                <option value="practice">Bài luyện tập</option>
                <option value="exam">Bài trong đề kiểm tra</option>
              </Select>
            </Field>
            <Field label="Độ khó">
              <Select value={exerciseForm.difficulty} onChange={(e) => setExerciseForm((f) => ({ ...f, difficulty: e.target.value }))}>
                <option value="basic">Cơ bản</option>
                <option value="intermediate">Trung bình</option>
                <option value="advanced">Nâng cao</option>
              </Select>
            </Field>
            <Field label="Lớp áp dụng">
              <Select value={exerciseForm.classId} onChange={(e) => setExerciseForm((f) => ({ ...f, classId: e.target.value }))}>
                <option value="">Mọi lớp</option>
                {data?.classes.filter((c) => c.status === 'active').map((cls) => (
                  <option key={cls.id} value={cls.id}>{cls.code}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-3" style={{ gap: '0.8rem' }}>
            <Field label="Hạn nộp">
              <Input type="date" value={exerciseForm.dueDate} onChange={(e) => setExerciseForm((f) => ({ ...f, dueDate: e.target.value }))} />
            </Field>
            <Field label="Trạng thái">
              <Select value={exerciseForm.status} onChange={(e) => setExerciseForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="draft">Bản nháp</option>
                <option value="published">Phát hành</option>
                <option value="archived">Lưu trữ</option>
              </Select>
            </Field>
            <Field label="Tổng điểm (tự tính)">
              <Input
                readOnly
                value={exerciseForm.questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0)}
              />
            </Field>
          </div>
          <Field label="Mô tả / hướng dẫn">
            <Textarea rows={2} value={exerciseForm.description} onChange={(e) => setExerciseForm((f) => ({ ...f, description: e.target.value }))} placeholder="Mục tiêu bài tập, lưu ý khi làm bài…" />
          </Field>

          <div className="ai-draft">
            <div className="ai-draft__head">
              <Bot size={15} />
              <span>Trợ lý soạn đề (mô phỏng, không gọi AI thật)</span>
            </div>
            {suggestion ? (
              <>
                <p className="small" style={{ lineHeight: 1.6 }}>
                  Đã tạo bản nháp {suggestion.questions.length} câu từ tham số mặc định (P* = {marketBase(DEFAULT_PARAMS).P},
                  Q* = {marketBase(DEFAULT_PARAMS).Q}). Hãy rà soát nội dung, đáp án và điểm trước khi dùng.
                </p>
                <div className="cluster" style={{ gap: '0.4rem' }}>
                  <Button size="sm" variant="soft" icon={CheckCircle2} onClick={applySuggestion}>Chèn vào biểu mẫu</Button>
                  <Button size="sm" variant="ghost" icon={X} onClick={() => setSuggestion(null)}>Bỏ qua</Button>
                </div>
              </>
            ) : (
              <Button size="sm" variant="soft" icon={Sparkles} onClick={generateDraft}>
                Gợi ý 3 câu hỏi mẫu
              </Button>
            )}
          </div>

          <div className="between" style={{ borderTop: '1px solid var(--line)', paddingTop: '0.9rem' }}>
            <strong style={{ fontSize: '0.9rem' }}>Câu hỏi ({exerciseForm.questions.length})</strong>
            <div className="cluster" style={{ gap: '0.4rem' }}>
              <Button size="sm" variant="ghost" icon={Plus} onClick={() => addQuestion('mc')}>Trắc nghiệm</Button>
              <Button size="sm" variant="ghost" icon={Plus} onClick={() => addQuestion('numeric')}>Điền số</Button>
            </div>
          </div>

          <div className="questions-editor">
            {exerciseForm.questions.map((question, index) => (
              <div key={question.key} className="q-editor">
                <div className="q-editor__head">
                  <span className="q-number">{index + 1}</span>
                  <span className="q-editor__title">{question.type === 'mc' ? 'Trắc nghiệm' : 'Điền số'}</span>
                  <div className="cluster" style={{ marginLeft: 'auto', gap: '0.4rem' }}>
                    <Select
                      value={question.type}
                      onChange={(e) => updateQuestion(index, { type: e.target.value, answer: '' })}
                      aria-label={`Loại câu ${index + 1}`}
                      style={{ width: 'auto' }}
                    >
                      <option value="mc">Trắc nghiệm</option>
                      <option value="numeric">Điền số</option>
                    </Select>
                    <Button size="sm" variant="ghost" icon={Trash2} onClick={() => removeQuestion(index)} aria-label={`Xóa câu ${index + 1}`} disabled={exerciseForm.questions.length === 1} />
                  </div>
                </div>
                <div className="q-editor__grid">
                  <Field label="Đề bài" required>
                    <Textarea rows={2} value={question.prompt} onChange={(e) => updateQuestion(index, { prompt: e.target.value })} placeholder="Nhập câu hỏi…" />
                  </Field>
                  <Field label="Điểm">
                    <Input type="number" min="0.5" step="0.5" value={question.points} onChange={(e) => updateQuestion(index, { points: e.target.value })} />
                  </Field>
                </div>

                {question.type === 'mc' ? (
                  <>
                    <div className="option-editor">
                      {question.options.slice(0, 4).map((option, optionIndex) => (
                        <div key={optionIndex} className="option-editor__row">
                          <span className="option-editor__key">{String.fromCharCode(65 + optionIndex)}</span>
                          <Input
                            value={option}
                            onChange={(e) => {
                              const options = [...question.options];
                              const previous = options[optionIndex];
                              options[optionIndex] = e.target.value;
                              updateQuestion(index, {
                                options,
                                answer: question.answer === previous ? e.target.value : question.answer,
                              });
                            }}
                            placeholder={`Lựa chọn ${String.fromCharCode(65 + optionIndex)}`}
                          />
                        </div>
                      ))}
                    </div>
                    <Field label="Đáp án đúng" hint="Chọn đúng nội dung của một lựa chọn ở trên.">
                      <Select value={question.answer} onChange={(e) => updateQuestion(index, { answer: e.target.value })}>
                        <option value="">— Chọn đáp án —</option>
                        {question.options.filter((o) => o.trim()).map((option, i) => (
                          <option key={`${option}-${i}`} value={option}>
                            {String.fromCharCode(65 + question.options.indexOf(option))}. {option}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </>
                ) : (
                  <div className="grid grid-3" style={{ gap: '0.8rem' }}>
                    <Field label="Đáp án (số)" required>
                      <Input value={question.answer} onChange={(e) => updateQuestion(index, { answer: e.target.value })} placeholder="80" />
                    </Field>
                    <Field label="Sai số cho phép">
                      <Input value={question.tolerance} onChange={(e) => updateQuestion(index, { tolerance: e.target.value })} placeholder="0.5" />
                    </Field>
                    <Field label="Đơn vị">
                      <Input value={question.unit} onChange={(e) => updateQuestion(index, { unit: e.target.value })} placeholder="sản phẩm" />
                    </Field>
                  </div>
                )}

                <Field label="Lời giải từng bước" hint="Mỗi dòng là một bước, hiển thị cho sinh viên sau khi chấm.">
                  <Textarea rows={3} value={question.solution} onChange={(e) => updateQuestion(index, { solution: e.target.value })} placeholder={'Bước 1…\nBước 2…\nKết luận…'} />
                </Field>
              </div>
            ))}
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(examModal)}
        onClose={() => setExamModal(null)}
        title={examModal?.mode === 'edit' ? 'Sửa đề kiểm tra' : 'Tạo đề kiểm tra'}
        sub="Chọn các bài tập đã soạn và đặt thời lượng làm bài."
        size="wide"
        footer={
          <>
            <Button variant="ghost" onClick={() => setExamModal(null)}>Hủy</Button>
            <Button variant="primary" icon={CheckCircle2} loading={saving} onClick={saveExam}>
              {examModal?.mode === 'edit' ? 'Lưu thay đổi' : 'Tạo đề'}
            </Button>
          </>
        }
      >
        <form onSubmit={saveExam} className="stack" style={{ gap: '1rem' }}>
          {formError ? <div className="alert alert--danger">{formError}</div> : null}
          <Field label="Tên đề" required>
            <Input value={examForm.title} onChange={(e) => setExamForm((f) => ({ ...f, title: e.target.value }))} placeholder="Ví dụ: Kiểm tra giữa kỳ – Chương 1–4" />
          </Field>
          <Field label="Mô tả">
            <Textarea rows={2} value={examForm.description} onChange={(e) => setExamForm((f) => ({ ...f, description: e.target.value }))} placeholder="Phạm vi kiến thức, lưu ý cho sinh viên…" />
          </Field>
          <div className="grid grid-4" style={{ gap: '0.8rem' }}>
            <Field label="Thời lượng (phút)">
              <Input type="number" min="5" value={examForm.duration} onChange={(e) => setExamForm((f) => ({ ...f, duration: e.target.value }))} />
            </Field>
            <Field label="Hạn nộp">
              <Input type="date" value={examForm.dueDate} onChange={(e) => setExamForm((f) => ({ ...f, dueDate: e.target.value }))} />
            </Field>
            <Field label="Lớp áp dụng">
              <Select value={examForm.classId} onChange={(e) => setExamForm((f) => ({ ...f, classId: e.target.value }))}>
                <option value="">Mọi lớp</option>
                {data?.classes.filter((c) => c.status === 'active').map((cls) => (
                  <option key={cls.id} value={cls.id}>{cls.code}</option>
                ))}
              </Select>
            </Field>
            <Field label="Trạng thái">
              <Select value={examForm.status} onChange={(e) => setExamForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="draft">Bản nháp</option>
                <option value="published">Phát hành</option>
                <option value="archived">Lưu trữ</option>
              </Select>
            </Field>
          </div>
          <div>
            <div className="between" style={{ marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.88rem' }}>Bài tập trong đề ({examForm.exerciseIds.length})</strong>
              <span className="tiny muted">
                Tổng điểm: {data?.exercises
                  .filter((e) => examForm.exerciseIds.includes(e.id))
                  .reduce((sum, e) => sum + e.maxScore, 0)}
              </span>
            </div>
            <div className="exam-picker">
              {data?.exercises.filter((e) => e.status === 'published' || examForm.exerciseIds.includes(e.id)).map((exercise) => (
                <label key={exercise.id} className={`check exam-picker__item ${examForm.exerciseIds.includes(exercise.id) ? 'is-selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={examForm.exerciseIds.includes(exercise.id)}
                    onChange={() => toggleExamExercise(exercise.id)}
                  />
                  <span>
                    <strong style={{ fontSize: '0.83rem', display: 'block' }}>{exercise.title}</strong>
                    <span className="tiny muted">{exercise.questions.length} câu · {exercise.maxScore} điểm · {data.topics.find((t) => t.id === exercise.topicId)?.code || '—'}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="tiny muted" style={{ marginTop: '0.4rem' }}>
              Chỉ hiển thị bài đã phát hành. Bài nháp cần phát hành trước khi đưa vào đề mới.
            </p>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={deleting}
        danger
        title={deleteTarget?.kind === 'exam' ? 'Xóa đề kiểm tra?' : 'Xóa bài tập?'}
        confirmLabel="Xóa vĩnh viễn"
        message={
          deleteTarget?.kind === 'exam'
            ? `Đề “${deleteTarget?.item?.title || ''}” sẽ bị xóa khỏi hệ thống. Bài làm của sinh viên không bị ảnh hưởng.`
            : `Bài tập “${deleteTarget?.item?.title || ''}” có thể không xóa được nếu đã có bài nộp. Khi đó hãy lưu trữ thay vì xóa.`
        }
      />
    </>
  );
}
