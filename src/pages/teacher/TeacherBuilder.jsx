import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Bot,
  Check,
  FilePlus2,
  LineChart,
  Pencil,
  PlayCircle,
  Save,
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
import { ConfirmDialog } from '../../components/ui/Modal.jsx';
import { SupplyDemandChart } from '../../components/charts/SupplyDemandChart.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import {
  DEFAULT_PARAMS,
  POLICY_META,
  describeMarket,
  simulatePolicy,
} from '../../utils/economics.js';
import { num } from '../../utils/format.js';

const POLICY_TYPES = ['tax', 'subsidy', 'ceiling', 'floor'];

const DEFAULT_ASSUMPTIONS = [
  'Thị trường cạnh tranh hoàn hảo, đường cung cầu tuyến tính.',
  'Chính sách áp dụng cho mọi đơn vị sản phẩm giao dịch.',
  'Không có chi phí quản lý và không có ngoại ứng.',
];

export function TeacherBuilder() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [graphs, simulations, topics] = await Promise.all([
      api.graphs.list(),
      api.simulations.list(),
      api.topics.list(),
    ]);
    return { graphs, simulations, topics };
  }, []);

  const [mode, setMode] = useState('graph');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    topicId: '',
    description: '',
    status: 'draft',
    params: { ...DEFAULT_PARAMS },
    policyType: 'tax',
    policyValue: 6,
    assumptions: DEFAULT_ASSUMPTIONS.join('\n'),
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const params = form.params;
  const policy = mode === 'simulation' ? { type: form.policyType, value: Number(form.policyValue) } : null;
  const simulation = useMemo(
    () => (policy ? simulatePolicy(params, policy) : null),
    [params, policy?.type, policy?.value]
  );

  useEffect(() => {
    setSuggestion('');
  }, [mode, editing]);

  function updateParam(key, value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return;
    const min = key.endsWith('Slope') ? 0.5 : 0;
    setForm((f) => ({ ...f, params: { ...f.params, [key]: Math.max(min, numeric) } }));
  }

  function updatePolicyType(nextType) {
    const meta = POLICY_META[nextType];
    setForm((f) => ({
      ...f,
      policyType: nextType,
      policyValue: Math.min(meta.max, Math.max(meta.min, Number(f.policyValue) || meta.min)),
    }));
  }

  function resetForm(nextMode = mode) {
    setMode(nextMode);
    setEditing(null);
    setFormError('');
    setSuggestion('');
    setForm({
      title: '',
      topicId: '',
      description: '',
      status: 'draft',
      params: { ...DEFAULT_PARAMS },
      policyType: 'tax',
      policyValue: 6,
      assumptions: DEFAULT_ASSUMPTIONS.join('\n'),
    });
  }

  function editItem(item, itemMode) {
    setMode(itemMode);
    setEditing(item);
    setFormError('');
    setSuggestion('');
    setForm({
      title: item.title,
      topicId: item.topicId || '',
      description: item.description || '',
      status: item.status,
      params: { ...DEFAULT_PARAMS, ...item.params },
      policyType: item.policy?.type || 'tax',
      policyValue: item.policy?.value || 6,
      assumptions: (item.assumptions || DEFAULT_ASSUMPTIONS).join('\n'),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSave(event) {
    event?.preventDefault();
    setFormError('');
    if (form.title.trim().length < 4) {
      setFormError('Tên đồ thị/mô phỏng cần ít nhất 4 ký tự.');
      return;
    }
    setSaving(true);
    try {
      const base = {
        title: form.title.trim(),
        topicId: form.topicId || null,
        description: form.description,
        params: form.params,
        status: form.status,
      };
      if (mode === 'graph') {
        if (editing) {
          await api.graphs.update(editing.id, base, user.id);
          toast.success('Đã cập nhật đồ thị.');
        } else {
          await api.graphs.create(base, user.id);
          toast.success('Đã tạo đồ thị mới.');
        }
      } else {
        const payload = {
          ...base,
          policy,
          assumptions: form.assumptions.split('\n').map((line) => line.trim()).filter(Boolean),
        };
        if (editing) {
          await api.simulations.update(editing.id, payload, user.id);
          toast.success('Đã cập nhật mô phỏng.');
        } else {
          await api.simulations.create(payload, user.id);
          toast.success('Đã tạo mô phỏng mới.');
        }
      }
      resetForm(mode);
      await reload();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu nội dung.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item, itemMode) {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      if (itemMode === 'graph') await api.graphs.update(item.id, { status: nextStatus }, user.id);
      else await api.simulations.update(item.id, { status: nextStatus }, user.id);
      toast.success(nextStatus === 'published' ? 'Đã phát hành cho sinh viên.' : 'Đã chuyển về bản nháp.');
      await reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'graph') await api.graphs.remove(deleteTarget.item.id, user.id);
      else await api.simulations.remove(deleteTarget.item.id, user.id);
      toast.success('Đã xóa nội dung.');
      if (editing?.id === deleteTarget.item.id) resetForm(mode);
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  function generateSuggestion() {
    const market = describeMarket(params);
    let text = market.headline;
    if (mode === 'simulation' && simulation?.after) {
      text += ` Sau khi áp dụng ${POLICY_META[form.policyType].short.toLowerCase()} mức ${num(form.policyValue, 0)}: `;
      text += `giá người mua ${num(simulation.after.priceConsumer)}, giá người bán ${num(simulation.after.priceProducer)}, lượng giao dịch ${num(simulation.after.quantity)}, tổn thất vô ích ${num(simulation.after.dwl, 0)}.`;
    } else {
      text += ` ${market.points[1]}`;
    }
    setSuggestion(text);
  }

  function acceptSuggestion() {
    setForm((f) => ({ ...f, description: f.description ? `${f.description}\n\n${suggestion}` : suggestion }));
    setSuggestion('');
    toast.success('Đã thêm gợi ý vào mô tả. Bạn có thể chỉnh sửa trước khi lưu.');
  }

  return (
    <>
      <PageHeader
        eyebrow="Giảng dạy"
        title="Xây dựng đồ thị & mô phỏng"
        sub="Thiết kế học liệu trực quan bằng tham số thật, xem trước và phát hành cho sinh viên."
        actions={
          <div className="segmented" role="tablist" aria-label="Loại học liệu">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'graph'}
              className={mode === 'graph' ? 'is-active' : ''}
              onClick={() => resetForm('graph')}
            >
              <LineChart size={14} /> Đồ thị
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'simulation'}
              className={mode === 'simulation' ? 'is-active' : ''}
              onClick={() => resetForm('simulation')}
            >
              <PlayCircle size={14} /> Mô phỏng
            </button>
          </div>
        }
      />

      <AsyncState loading={loading} error={error} onRetry={reload} label="Đang tải học liệu…">
        {data ? (
          <div className="builder-grid">
            <div className="stack" style={{ gap: '1rem' }}>
              <Card className="chart-card">
                <div className="chart-card__head">
                  <div>
                    <h2 className="chart-card__title">
                      Xem trước {mode === 'graph' ? 'đồ thị' : 'mô phỏng'}
                      {editing ? ' · đang sửa' : ''}
                    </h2>
                    <p className="chart-card__sub">
                      Qd = {params.dIntercept} − {params.dSlope}P · Qs = {params.sIntercept} + {params.sSlope}P
                    </p>
                  </div>
                  <Badge tone={form.status === 'published' ? 'success' : 'warning'}>
                    {form.status === 'published' ? 'Sẽ phát hành' : 'Bản nháp'}
                  </Badge>
                </div>
                <div className="chart-frame">
                  <SupplyDemandChart
                    params={params}
                    policy={policy}
                    showSurplus={mode === 'graph'}
                    ariaTitle="Xem trước học liệu tương tác"
                  />
                </div>

                <div className="control-grid">
                  <Field label="Hệ số chặn cầu (a)">
                    <Input type="number" value={params.dIntercept} onChange={(e) => updateParam('dIntercept', e.target.value)} />
                  </Field>
                  <Field label="Độ dốc cầu (b)">
                    <Input type="number" step="0.5" value={params.dSlope} onChange={(e) => updateParam('dSlope', e.target.value)} />
                  </Field>
                  <Field label="Hệ số chặn cung (c)">
                    <Input type="number" value={params.sIntercept} onChange={(e) => updateParam('sIntercept', e.target.value)} />
                  </Field>
                  <Field label="Độ dốc cung (d)">
                    <Input type="number" step="0.5" value={params.sSlope} onChange={(e) => updateParam('sSlope', e.target.value)} />
                  </Field>
                </div>

                {mode === 'simulation' ? (
                  <div className="control-grid" style={{ marginTop: '0.8rem' }}>
                    <Field label="Loại chính sách">
                      <Select value={form.policyType} onChange={(e) => updatePolicyType(e.target.value)}>
                        {POLICY_TYPES.map((type) => (
                          <option key={type} value={type}>{POLICY_META[type].label}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label={`Mức ${POLICY_META[form.policyType].short.toLowerCase()}`} hint={POLICY_META[form.policyType].unit}>
                      <Input
                        type="number"
                        min={POLICY_META[form.policyType].min}
                        max={POLICY_META[form.policyType].max}
                        value={form.policyValue}
                        onChange={(e) => setForm((f) => ({ ...f, policyValue: e.target.value }))}
                      />
                    </Field>
                  </div>
                ) : null}

                {mode === 'simulation' && simulation?.after ? (
                  <div className="readout-grid" style={{ marginTop: '0.8rem' }}>
                    <div className="readout"><span className="readout__label">Giá người mua</span><span className="readout__value">{num(simulation.after.priceConsumer)}</span></div>
                    <div className="readout"><span className="readout__label">Giá người bán</span><span className="readout__value">{num(simulation.after.priceProducer)}</span></div>
                    <div className="readout"><span className="readout__label">Lượng giao dịch</span><span className="readout__value">{num(simulation.after.quantity)}</span></div>
                    <div className="readout"><span className="readout__label">DWL</span><span className="readout__value">{num(simulation.after.dwl, 0)}</span></div>
                  </div>
                ) : null}
              </Card>

              <Card className="card--pad">
                <CardHead
                  title={`${mode === 'graph' ? 'Đồ thị' : 'Mô phỏng'} đã tạo`}
                  sub="Sửa, phát hành hoặc xóa học liệu của bạn."
                  action={<Badge tone="neutral">{data[mode === 'graph' ? 'graphs' : 'simulations'].length}</Badge>}
                />
                <div className="stack" style={{ gap: '0.5rem', marginTop: '0.8rem' }}>
                  {data[mode === 'graph' ? 'graphs' : 'simulations'].map((item) => (
                    <div key={item.id} className="content-item">
                      <span className="list-row__icon">
                        {mode === 'graph' ? <LineChart /> : <PlayCircle />}
                      </span>
                      <div className="content-item__body">
                        <div className="cluster" style={{ gap: '0.4rem' }}>
                          <strong className="small">{item.title}</strong>
                          <StatusBadge status={item.status} />
                        </div>
                        <span className="tiny muted">
                          {data.topics.find((t) => t.id === item.topicId)?.code || 'Chưa gắn chủ đề'}
                          {item.policy ? ` · ${POLICY_META[item.policy.type]?.short || item.policy.type} ${num(item.policy.value, 0)}` : ''}
                        </span>
                      </div>
                      <div className="cluster" style={{ gap: '0.2rem' }}>
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => editItem(item, mode)} aria-label={`Sửa ${item.title}`} />
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={item.status === 'published' ? Archive : Check}
                          onClick={() => toggleStatus(item, mode)}
                          aria-label={item.status === 'published' ? 'Chuyển về nháp' : 'Phát hành'}
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Trash2}
                          onClick={() => setDeleteTarget({ type: mode, item })}
                          aria-label={`Xóa ${item.title}`}
                        />
                      </div>
                    </div>
                  ))}
                  {!data[mode === 'graph' ? 'graphs' : 'simulations'].length ? (
                    <EmptyState
                      icon={FilePlus2}
                      title="Chưa có học liệu"
                      text="Điền biểu mẫu bên phải và bấm Lưu để tạo bản đầu tiên."
                    />
                  ) : null}
                </div>
              </Card>
            </div>

            <aside className="builder-side">
              <Card className="card--pad">
                <CardHead
                  title={editing ? 'Sửa học liệu' : `Tạo ${mode === 'graph' ? 'đồ thị' : 'mô phỏng'} mới`}
                  sub={editing ? 'Thay đổi sẽ áp dụng cho học liệu đang chọn.' : 'Lưu ở dạng nháp, phát hành khi đã sẵn sàng.'}
                />
                <form onSubmit={handleSave} className="stack" style={{ gap: '0.9rem', marginTop: '0.9rem' }}>
                  {formError ? <div className="alert alert--danger">{formError}</div> : null}
                  <Field label="Tên học liệu" required>
                    <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Ví dụ: Thuế và gánh nặng thuế" />
                  </Field>
                  <div className="grid grid-2" style={{ gap: '0.8rem' }}>
                    <Field label="Chủ đề">
                      <Select value={form.topicId} onChange={(e) => setForm((f) => ({ ...f, topicId: e.target.value }))}>
                        <option value="">— Chưa gắn —</option>
                        {data.topics.filter((t) => t.status !== 'archived').map((topic) => (
                          <option key={topic.id} value={topic.id}>{topic.code} · {topic.title}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Trạng thái">
                      <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                        <option value="draft">Bản nháp</option>
                        <option value="published">Phát hành</option>
                      </Select>
                    </Field>
                  </div>
                  <Field
                    label="Mô tả / hướng dẫn"
                    hint="Sinh viên sẽ đọc phần này trước khi tương tác."
                  >
                    <Textarea rows={5} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Mục tiêu, cách đọc đồ thị, câu hỏi gợi mở…" />
                  </Field>

                  {mode === 'simulation' ? (
                    <Field label="Giả định của mô hình" hint="Mỗi dòng là một giả định.">
                      <Textarea rows={4} value={form.assumptions} onChange={(e) => setForm((f) => ({ ...f, assumptions: e.target.value }))} />
                    </Field>
                  ) : null}

                  <div className="ai-draft">
                    <div className="ai-draft__head">
                      <Bot size={15} />
                      <span>Gợi ý mô tả (mô phỏng, không gọi AI thật)</span>
                    </div>
                    {suggestion ? (
                      <>
                        <p className="small" style={{ lineHeight: 1.65 }}>{suggestion}</p>
                        <div className="cluster" style={{ gap: '0.4rem' }}>
                          <Button size="sm" variant="soft" icon={Check} onClick={acceptSuggestion}>Dùng gợi ý</Button>
                          <Button size="sm" variant="ghost" icon={X} onClick={() => setSuggestion('')}>Bỏ qua</Button>
                        </div>
                      </>
                    ) : (
                      <Button size="sm" variant="soft" icon={Sparkles} onClick={generateSuggestion}>
                        Tạo gợi ý từ tham số hiện tại
                      </Button>
                    )}
                  </div>

                  <div className="cluster" style={{ justifyContent: 'flex-end' }}>
                    {editing ? <Button variant="ghost" onClick={() => resetForm(mode)}>Hủy sửa</Button> : null}
                    <Button type="submit" variant="primary" icon={Save} loading={saving}>
                      {editing ? 'Lưu thay đổi' : 'Tạo học liệu'}
                    </Button>
                  </div>
                </form>
              </Card>
            </aside>
          </div>
        ) : null}
      </AsyncState>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={deleting}
        danger
        title="Xóa học liệu?"
        confirmLabel="Xóa vĩnh viễn"
        message={`“${deleteTarget?.item?.title || ''}” sẽ bị xóa khỏi thư viện. Thao tác không thể hoàn tác.`}
      />
    </>
  );
}
