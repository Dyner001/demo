import { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Gift,
  Info,
  Landmark,
  LineChart,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { RangeField } from '../../components/ui/Field.jsx';
import { SupplyDemandChart } from '../../components/charts/SupplyDemandChart.jsx';
import {
  DEFAULT_PARAMS,
  POLICY_META,
  equilibrium,
  marketBase,
  policyNarrative,
  simulatePolicy,
} from '../../utils/economics.js';
import { num } from '../../utils/format.js';

const POLICY_ICONS = {
  tax: Landmark,
  subsidy: Gift,
  ceiling: ArrowDownToLine,
  floor: ArrowUpFromLine,
};

const DEFAULT_VALUES = { tax: 6, subsidy: 5, ceiling: 14, floor: 26 };

const TYPE_ORDER = ['tax', 'subsidy', 'ceiling', 'floor'];

export function Simulation() {
  const [type, setType] = useState('tax');
  const [value, setValue] = useState(DEFAULT_VALUES.tax);

  const policy = { type, value };
  const result = simulatePolicy(DEFAULT_PARAMS, policy);
  const baseEq = equilibrium(DEFAULT_PARAMS);
  const meta = POLICY_META[type];
  const narrative = useMemo(
    () => policyNarrative({ ...result, policy }),
    [result, policy]
  );

  function chooseType(nextType) {
    setType(nextType);
    setValue(DEFAULT_VALUES[nextType]);
  }

  return (
    <>
      <PageHeader
        eyebrow="Chương 4 · Chính sách thị trường"
        title="Mô phỏng chính sách"
        sub="Chọn một công cụ can thiệp, điều chỉnh mức áp dụng và so sánh thị trường trước – sau trên cùng một đồ thị."
        actions={
          <Button variant="ghost" to="/student/graph" icon={LineChart}>
            Về phòng học đồ thị
          </Button>
        }
      />

      <Card className="card--pad" style={{ marginBottom: '1.25rem' }}>
        <CardHead
          title="Chọn chính sách"
          sub={`Thị trường gốc cân bằng tại P* = ${baseEq.P}, Q* = ${baseEq.Q}.`}
        />
        <div className="policy-grid" role="group" aria-label="Chọn loại chính sách">
          {TYPE_ORDER.map((key) => {
            const Icon = POLICY_ICONS[key];
            const item = POLICY_META[key];
            return (
              <button
                key={key}
                type="button"
                className="policy-option"
                aria-pressed={type === key}
                onClick={() => chooseType(key)}
              >
                <span className={`policy-option__icon policy-option__icon--${item.color}`}>
                  <Icon />
                </span>
                <strong>{item.label}</strong>
                <span>{item.hint}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="lab-grid">
        <Card className="chart-card">
          <div className="chart-card__head">
            <div>
              <h2 className="chart-card__title">{meta.label}</h2>
              <p className="chart-card__sub">{meta.hint}</p>
            </div>
            <span className={`badge badge--${result.binding ? 'success' : 'neutral'}`}>
              {result.binding ? 'Đang ràng buộc' : 'Không ràng buộc'}
            </span>
          </div>

          <div className="chart-frame">
            <SupplyDemandChart
              params={DEFAULT_PARAMS}
              policy={policy}
              showSurplus={false}
              ariaTitle={`Mô phỏng ${meta.label} mức ${value}`}
            />
          </div>

          <div style={{ marginTop: '1.1rem' }}>
            <RangeField
              label={`Mức ${meta.short.toLowerCase()}`}
              value={value}
              min={meta.min}
              max={meta.max}
              step={meta.step}
              onChange={setValue}
              unit={meta.unit}
              format={(v) => num(v, 0)}
            />
          </div>

          <div className="insight" style={{ marginTop: '1rem' }}>
            <div className="insight__head">
              <Sparkles aria-hidden="true" /> {narrative.title}
            </div>
            {narrative.paragraphs[0]}
          </div>
        </Card>

        <aside className="lab-side">
          <Card className="policy-result">
            <div className="policy-result__head">
              <div>
                <span className="eyebrow" style={{ fontSize: '0.62rem' }}>Kết quả mô phỏng</span>
                <strong style={{ display: 'block', fontSize: '1rem', marginTop: '0.2rem' }}>
                  {result.after ? `Mức ${meta.short.toLowerCase()}: ${num(value, 0)}` : 'Chưa có thay đổi'}
                </strong>
              </div>
              <span className={`status-chip ${result.binding ? 'status-chip--warn' : ''}`}>
                {result.binding ? 'Có tác động' : 'Trung tính'}
              </span>
            </div>
            <div className="policy-result__body">
              {result.after ? (
                <div className="readout-grid">
                  <div className="readout">
                    <span className="readout__label">Giá người mua trả</span>
                    <span className="readout__value">{num(result.after.priceConsumer)}</span>
                  </div>
                  <div className="readout">
                    <span className="readout__label">Giá người bán nhận</span>
                    <span className="readout__value">{num(result.after.priceProducer)}</span>
                  </div>
                  <div className="readout readout--highlight">
                    <span className="readout__label">Lượng giao dịch</span>
                    <span className="readout__value">{num(result.after.quantity)}</span>
                  </div>
                  <div className="readout">
                    <span className="readout__label">Tổn thất vô ích</span>
                    <span className="readout__value">{num(result.after.dwl, 0)}</span>
                  </div>
                  {result.after.shortage != null ? (
                    <div className="readout">
                      <span className="readout__label">Thiếu hụt</span>
                      <span className="readout__value delta-down">{num(result.after.shortage, 0)}</span>
                    </div>
                  ) : null}
                  {result.after.surplus != null ? (
                    <div className="readout">
                      <span className="readout__label">Dư thừa</span>
                      <span className="readout__value delta-up">{num(result.after.surplus, 0)}</span>
                    </div>
                  ) : null}
                  {type === 'tax' ? (
                    <>
                      <div className="readout">
                        <span className="readout__label">Ngân sách thu</span>
                        <span className="readout__value">{num(result.after.gov, 0)}</span>
                      </div>
                      <div className="readout">
                        <span className="readout__label">Thặng dư xã hội</span>
                        <span className="readout__value">{num(result.after.total, 0)}</span>
                      </div>
                    </>
                  ) : null}
                  {type === 'subsidy' ? (
                    <div className="readout">
                      <span className="readout__label">Ngân sách chi</span>
                      <span className="readout__value">{num(Math.abs(result.after.gov), 0)}</span>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="alert alert--info" style={{ marginTop: '0.6rem' }}>
                  <Info size={16} />
                  <span>{result.note}</span>
                </div>
              )}
            </div>
          </Card>

          {type === 'tax' && result.after ? (
            <Card className="card--pad">
              <CardHead title="Ai gánh thuế?" sub="Gánh nặng chia theo độ co giãn tương đối." />
              <div className="burden">
                <div className="burden__bar">
                  <span style={{ width: `${result.after.consumerShare}%` }} className="burden__buyer" />
                  <span style={{ width: `${result.after.producerShare}%` }} className="burden__seller" />
                </div>
                <div className="between small">
                  <span>Người mua {num(result.after.consumerShare, 0)}%</span>
                  <span>Người bán {num(result.after.producerShare, 0)}%</span>
                </div>
                <p className="small muted" style={{ marginTop: '0.5rem' }}>
                  Người mua trả thêm {num(result.after.consumerBurden)} và người bán nhận ít hơn{' '}
                  {num(result.after.producerBurden)} trên mỗi sản phẩm.
                </p>
              </div>
            </Card>
          ) : null}

          <Card className="card--pad">
            <CardHead title="Giả định của mô hình" icon={TriangleAlert} />
            <ul className="assumption-list">
              <li>Đường cung và cầu là đường thẳng, thị trường cạnh tranh hoàn hảo.</li>
              <li>Không có ngoại ứng, thông tin đầy đủ và hàng hóa đồng nhất.</li>
              <li>Thuế/trợ cấp là khoản cố định trên mỗi đơn vị sản phẩm.</li>
              <li>Chính phủ thực thi chính sách giá hiệu quả, không phát sinh chi phí quản lý.</li>
              <li>Số liệu là minh họa học tập, không phản ánh thị trường thực tế.</li>
            </ul>
          </Card>
        </aside>
      </div>

      <Card className="card--pad" style={{ marginTop: '1.25rem' }}>
        <CardHead title="So sánh trước và sau chính sách" sub="Các chỉ tiêu chính trên cùng một thị trường." />
        <div className="table-wrap" style={{ marginTop: '0.8rem' }}>
          <table className="table">
            <caption className="sr-only">So sánh thị trường trước và sau khi áp dụng chính sách</caption>
            <thead>
              <tr>
                <th scope="col">Chỉ tiêu</th>
                <th scope="col">Trước chính sách</th>
                <th scope="col">Sau chính sách</th>
                <th scope="col">Thay đổi</th>
              </tr>
            </thead>
            <tbody>
              <CompareRow label="Giá người mua trả" before={result.base.P} after={result.after?.priceConsumer} />
              <CompareRow label="Lượng giao dịch" before={result.base.Q} after={result.after?.quantity} />
              <CompareRow label="Thặng dư tiêu dùng" before={result.base.cs} after={result.after?.cs} digits={0} />
              <CompareRow label="Thặng dư sản xuất" before={result.base.ps} after={result.after?.ps} digits={0} />
              <CompareRow label="Tổng thặng dư xã hội" before={result.base.total} after={result.after?.total} digits={0} />
            </tbody>
          </table>
        </div>
        <div className="stack" style={{ gap: '0.4rem', marginTop: '1rem' }}>
          {narrative.paragraphs.map((paragraph, index) => (
            <p key={index} className="small" style={{ color: 'var(--ink-2)', lineHeight: 1.7 }}>
              {paragraph}
            </p>
          ))}
        </div>
      </Card>
    </>
  );
}

function CompareRow({ label, before, after, digits = 2 }) {
  const diff = before != null && after != null ? after - before : null;
  return (
    <tr>
      <th scope="row" style={{ fontWeight: 500 }}>{label}</th>
      <td>{num(before, digits)}</td>
      <td>{after != null ? num(after, digits) : '—'}</td>
      <td>
        {diff == null ? (
          <span className="delta-flat">—</span>
        ) : (
          <span className={diff > 0 ? 'delta-up' : diff < 0 ? 'delta-down' : 'delta-flat'}>
            {diff > 0 ? '+' : ''}{num(diff, digits)}
          </span>
        )}
      </td>
    </tr>
  );
}
