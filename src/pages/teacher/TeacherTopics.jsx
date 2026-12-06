import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  ChevronRight,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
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
import { difficultyLabel, subjectLabel } from '../../utils/format.js';

const EMPTY_TOPIC = {
  code: '',
  title: '',
  subject: 'micro',
  description: '',
  order: '',
  status: 'draft',
};

const EMPTY_CONCEPT = {
  title: '',
  summary: '',
  formula: '',
  example: '',
  difficulty: 'basic',
  status: 'published',
};

export function TeacherTopics() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [topics, concepts] = await Promise.all([api.topics.list(), api.concepts.list()]);
    return { topics, concepts };
  }, []);

  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('all');
  const [status, setStatus] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  const [topicModal, setTopicModal] = useState(null);
  const [topicForm, setTopicForm] = useState(EMPTY_TOPIC);
  const [conceptModal, setConceptModal] = useState(null);
  const [conceptForm, setConceptForm] = useState(EMPTY_CONCEPT);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.topics
      .filter((topic) => {
        if (subject !== 'all' && topic.subject !== subject) return false;
        if (status !== 'all' && topic.status !== status) return false;
        if (search.trim() && !`${topic.title} ${topic.code}`.toLowerCase().includes(search.trim().toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => a.order - b.order);
  }, [data, search, subject, status]);

  const selected = useMemo(() => {
    if (!data) return null;
    return data.topics.find((t) => t.id === selectedId) || filtered[0] || data.topics[0] || null;
  }, [data, selectedId, filtered]);

  const concepts = useMemo(
    () => (data && selected ? data.concepts.filter((c) => c.topicId === selected.id) : []),
    [data, selected]
  );

  useEffect(() => {
    if (!selectedId && selected) setSelectedId(selected.id);
  }, [selected, selectedId]);

  function openTopicCreate() {
    setTopicForm({ ...EMPTY_TOPIC, code: `C${(data?.topics.length || 0) + 1}`, order: String((data?.topics.length || 0) + 1) });
    setFormError('');
    setTopicModal({ mode: 'create' });
  }

  function openTopicEdit(topic) {
    setTopicForm({
      code: topic.code,
      title: topic.title,
      subject: topic.subject,
      description: topic.description,
      order: String(topic.order),
      status: topic.status,
    });
    setFormError('');
    setTopicModal({ mode: 'edit', topic });
  }

  async function saveTopic(event) {
    event.preventDefault();
    setFormError('');
    if (topicForm.title.trim().length < 3) {
      setFormError('Tên chủ đề cần ít nhất 3 ký tự.');
      return;
    }
    setSaving(true);
    try {
      if (topicModal.mode === 'create') {
        const created = await api.topics.create(
          { ...topicForm, order: Number(topicForm.order) || undefined },
          user.id
        );
        setSelectedId(created.id);
        toast.success('Đã tạo chủ đề mới.');
      } else {
        await api.topics.update(topicModal.topic.id, topicForm, user.id);
        toast.success('Đã cập nhật chủ đề.');
      }
      setTopicModal(null);
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu chủ đề.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(topic) {
    try {
      if (topic.status === 'archived') {
        await api.topics.update(topic.id, { status: 'draft' }, user.id);
        toast.success('Đã khôi phục chủ đề về bản nháp.');
      } else {
        await api.topics.update(topic.id, { status: 'archived' }, user.id);
        toast.success('Đã lưu trữ chủ đề. Nội dung vẫn giữ nguyên.');
      }
      await reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function openConceptCreate() {
    if (!selected) return;
    setConceptForm(EMPTY_CONCEPT);
    setFormError('');
    setConceptModal({ mode: 'create' });
  }

  function openConceptEdit(concept) {
    setConceptForm({
      title: concept.title,
      summary: concept.summary,
      formula: concept.formula,
      example: concept.example,
      difficulty: concept.difficulty,
      status: concept.status,
    });
    setFormError('');
    setConceptModal({ mode: 'edit', concept });
  }

  async function saveConcept(event) {
    event.preventDefault();
    setFormError('');
    if (!conceptForm.title.trim()) {
      setFormError('Cần nhập tên khái niệm.');
      return;
    }
    setSaving(true);
    try {
      if (conceptModal.mode === 'create') {
        await api.concepts.create({ ...conceptForm, topicId: selected.id }, user.id);
        toast.success('Đã thêm khái niệm.');
      } else {
        await api.concepts.update(conceptModal.concept.id, conceptForm, user.id);
        toast.success('Đã cập nhật khái niệm.');
      }
      setConceptModal(null);
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu khái niệm.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'topic') {
        await api.topics.remove(deleteTarget.id, user.id);
        if (selected?.id === deleteTarget.id) setSelectedId(null);
        toast.success('Đã xóa chủ đề.');
      } else {
        await api.concepts.remove(deleteTarget.id);
        toast.success('Đã xóa khái niệm.');
      }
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
        title="Chủ đề & khái niệm"
        sub="Tổ chức nội dung môn học, soạn khái niệm trọng tâm và lưu trữ chủ đề không còn sử dụng."
        actions={<Button variant="primary" icon={Plus} onClick={openTopicCreate}>Thêm chủ đề</Button>}
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải nội dung môn học…">
        {data ? (
          <div className="topic-admin">
            <Card className="card--pad">
              <div className="toolbar toolbar--stack">
                <div className="search-field">
                  <Search size={16} />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm chủ đề hoặc mã…"
                    aria-label="Tìm chủ đề"
                  />
                </div>
                <div className="cluster">
                  <Select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Lọc môn học">
                    <option value="all">Cả vi mô & vĩ mô</option>
                    <option value="micro">Kinh tế vi mô</option>
                    <option value="macro">Kinh tế vĩ mô</option>
                  </Select>
                  <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái">
                    <option value="all">Mọi trạng thái</option>
                    <option value="published">Đã phát hành</option>
                    <option value="draft">Bản nháp</option>
                    <option value="archived">Đã lưu trữ</option>
                  </Select>
                </div>
              </div>

              {filtered.length ? (
                <div className="stack" style={{ gap: '0.5rem', marginTop: '1rem' }}>
                  {filtered.map((topic, index) => (
                    <button
                      key={topic.id}
                      type="button"
                      className={`topic-item ${selected?.id === topic.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedId(topic.id)}
                    >
                      <span className="topic-item__index">{String(topic.order).padStart(2, '0')}</span>
                      <span className="topic-item__body">
                        <span className="cluster" style={{ gap: '0.4rem' }}>
                          <span className="topic-item__title">{topic.title}</span>
                          <StatusBadge status={topic.status} />
                        </span>
                        <span className="topic-item__meta">
                          {topic.code} · {subjectLabel[topic.subject]} · {data.concepts.filter((c) => c.topicId === topic.id).length} khái niệm
                        </span>
                      </span>
                      <span className="topic-item__actions">
                        <ChevronRight size={16} />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={BookOpen}
                  title="Không tìm thấy chủ đề"
                  text="Thử đổi bộ lọc hoặc tạo chủ đề mới cho học kỳ này."
                  action={<Button size="sm" variant="soft" onClick={openTopicCreate}>Thêm chủ đề</Button>}
                />
              )}
              <p className="tiny muted" style={{ marginTop: '0.8rem' }}>
                {filtered.length}/{data.topics.length} chủ đề · chọn một chủ đề để quản lý khái niệm bên phải.
              </p>
            </Card>

            <Card className="card--pad">
              {selected ? (
                <>
                  <CardHead
                    title={selected.title}
                    sub={`${selected.code} · ${subjectLabel[selected.subject]} · cập nhật gần nhất ${selected.updatedAt ? new Date(selected.updatedAt).toLocaleDateString('vi-VN') : '—'}`}
                    action={
                      <div className="cluster" style={{ gap: '0.3rem' }}>
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openTopicEdit(selected)}>
                          Sửa
                        </Button>
                        <Button size="sm" variant="ghost" icon={selected.status === 'archived' ? ArchiveRestore : Archive} onClick={() => toggleArchive(selected)}>
                          {selected.status === 'archived' ? 'Khôi phục' : 'Lưu trữ'}
                        </Button>
                        <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDeleteTarget({ type: 'topic', id: selected.id, title: selected.title })}>
                          Xóa
                        </Button>
                      </div>
                    }
                  />
                  <p className="small" style={{ color: 'var(--ink-2)', lineHeight: 1.7, marginTop: '0.6rem' }}>{selected.description || 'Chưa có mô tả cho chủ đề này.'}</p>

                  <div className="between" style={{ marginTop: '1.2rem', paddingBottom: '0.6rem', borderBottom: '1px solid var(--line)' }}>
                    <div className="cluster" style={{ gap: '0.4rem' }}>
                      <Layers size={16} />
                      <strong style={{ fontSize: '0.92rem' }}>Khái niệm trọng tâm</strong>
                      <Badge tone="neutral">{concepts.length}</Badge>
                    </div>
                    <Button size="sm" variant="secondary" icon={Plus} onClick={openConceptCreate}>Thêm khái niệm</Button>
                  </div>

                  {concepts.length ? (
                    <div className="concept-list" style={{ marginTop: '0.4rem' }}>
                      {concepts.map((concept) => (
                        <div key={concept.id} className="concept-row">
                          <div style={{ minWidth: 0 }}>
                            <div className="cluster" style={{ gap: '0.45rem' }}>
                              <span className="concept-row__title">{concept.title}</span>
                              <Badge tone={concept.difficulty === 'advanced' ? 'danger' : concept.difficulty === 'intermediate' ? 'info' : 'neutral'}>
                                {difficultyLabel[concept.difficulty]}
                              </Badge>
                              {concept.status === 'draft' ? <Badge tone="warning">Nháp</Badge> : null}
                            </div>
                            <p className="small muted" style={{ marginTop: '0.1rem' }}>{concept.summary}</p>
                            {concept.formula ? <span className="concept-row__formula">{concept.formula}</span> : null}
                            {concept.example ? <p className="tiny muted" style={{ marginTop: '0.2rem' }}>Ví dụ: {concept.example}</p> : null}
                          </div>
                          <div className="concept-row__actions">
                            <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openConceptEdit(concept)} aria-label={`Sửa ${concept.title}`} />
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={Trash2}
                              onClick={() => setDeleteTarget({ type: 'concept', id: concept.id, title: concept.title })}
                              aria-label={`Xóa ${concept.title}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="concept-empty">
                      <Layers size={22} />
                      <strong>Chưa có khái niệm</strong>
                      <p>Thêm khái niệm đầu tiên để sinh viên thấy trong phần xem trước bài học.</p>
                      <Button size="sm" variant="soft" icon={Plus} onClick={openConceptCreate}>Thêm khái niệm</Button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState title="Chọn một chủ đề" text="Danh sách khái niệm sẽ hiển thị ở đây." />
              )}
            </Card>
          </div>
        ) : null}
      </AsyncState>

      <Modal
        open={Boolean(topicModal)}
        onClose={() => setTopicModal(null)}
        title={topicModal?.mode === 'edit' ? 'Sửa chủ đề' : 'Thêm chủ đề mới'}
        sub="Chủ đề đã phát hành sẽ hiển thị cho sinh viên trong lớp."
        footer={
          <>
            <Button variant="ghost" onClick={() => setTopicModal(null)}>Hủy</Button>
            <Button variant="primary" onClick={saveTopic} loading={saving}>Lưu chủ đề</Button>
          </>
        }
      >
        <form onSubmit={saveTopic} className="stack" style={{ gap: '0.9rem' }}>
          {formError ? <div className="alert alert--danger">{formError}</div> : null}
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Mã chủ đề">
              <Input value={topicForm.code} onChange={(e) => setTopicForm((f) => ({ ...f, code: e.target.value }))} placeholder="C6" />
            </Field>
            <Field label="Thứ tự">
              <Input type="number" min="1" value={topicForm.order} onChange={(e) => setTopicForm((f) => ({ ...f, order: e.target.value }))} />
            </Field>
          </div>
          <Field label="Tên chủ đề" required>
            <Input value={topicForm.title} onChange={(e) => setTopicForm((f) => ({ ...f, title: e.target.value }))} placeholder="Ví dụ: Độ co giãn của cầu" />
          </Field>
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Môn học">
              <Select value={topicForm.subject} onChange={(e) => setTopicForm((f) => ({ ...f, subject: e.target.value }))}>
                <option value="micro">Kinh tế vi mô</option>
                <option value="macro">Kinh tế vĩ mô</option>
              </Select>
            </Field>
            <Field label="Trạng thái">
              <Select value={topicForm.status} onChange={(e) => setTopicForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="draft">Bản nháp</option>
                <option value="published">Phát hành</option>
                <option value="archived">Lưu trữ</option>
              </Select>
            </Field>
          </div>
          <Field label="Mô tả ngắn">
            <Textarea value={topicForm.description} onChange={(e) => setTopicForm((f) => ({ ...f, description: e.target.value }))} rows={3} placeholder="Mục tiêu và nội dung chính của chủ đề…" />
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(conceptModal)}
        onClose={() => setConceptModal(null)}
        title={conceptModal?.mode === 'edit' ? 'Sửa khái niệm' : 'Thêm khái niệm'}
        sub={selected ? `Thuộc chủ đề: ${selected.title}` : ''}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConceptModal(null)}>Hủy</Button>
            <Button variant="primary" onClick={saveConcept} loading={saving}>Lưu khái niệm</Button>
          </>
        }
      >
        <form onSubmit={saveConcept} className="stack" style={{ gap: '0.9rem' }}>
          {formError ? <div className="alert alert--danger">{formError}</div> : null}
          <Field label="Tên khái niệm" required>
            <Input value={conceptForm.title} onChange={(e) => setConceptForm((f) => ({ ...f, title: e.target.value }))} placeholder="Ví dụ: Thặng dư tiêu dùng" />
          </Field>
          <Field label="Tóm tắt">
            <Textarea value={conceptForm.summary} onChange={(e) => setConceptForm((f) => ({ ...f, summary: e.target.value }))} rows={2} placeholder="Giải thích ngắn gọn bằng ngôn ngữ sinh viên…" />
          </Field>
          <Field label="Công thức (nếu có)" hint="Hiển thị dạng công thức nổi bật.">
            <Input value={conceptForm.formula} onChange={(e) => setConceptForm((f) => ({ ...f, formula: e.target.value }))} placeholder="CS = ½ × (P_max − P*) × Q*" />
          </Field>
          <Field label="Ví dụ minh họa">
            <Textarea value={conceptForm.example} onChange={(e) => setConceptForm((f) => ({ ...f, example: e.target.value }))} rows={2} placeholder="Một tình huống thực tế ngắn…" />
          </Field>
          <div className="grid grid-2" style={{ gap: '0.8rem' }}>
            <Field label="Độ khó">
              <Select value={conceptForm.difficulty} onChange={(e) => setConceptForm((f) => ({ ...f, difficulty: e.target.value }))}>
                <option value="basic">Cơ bản</option>
                <option value="intermediate">Trung bình</option>
                <option value="advanced">Nâng cao</option>
              </Select>
            </Field>
            <Field label="Trạng thái">
              <Select value={conceptForm.status} onChange={(e) => setConceptForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="published">Hiển thị</option>
                <option value="draft">Ẩn (nháp)</option>
              </Select>
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={deleting}
        danger
        title={deleteTarget?.type === 'topic' ? 'Xóa chủ đề?' : 'Xóa khái niệm?'}
        confirmLabel="Xóa vĩnh viễn"
        message={
          deleteTarget?.type === 'topic'
            ? `Chủ đề “${deleteTarget?.title}” chỉ xóa được khi không còn bài tập hay đồ thị liên kết. Nếu đang được dùng, hãy lưu trữ thay vì xóa.`
            : `Khái niệm “${deleteTarget?.title}” sẽ bị xóa khỏi chủ đề. Thao tác không thể hoàn tác.`
        }
      />
    </>
  );
}
