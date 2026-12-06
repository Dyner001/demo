import { useMemo, useState } from 'react';
import { Equal, Info, RotateCcw, SlidersHorizontal, Sparkles, TrendingUp } from 'lucide-react';
import { PageHeader } from '../../components/ui/Table.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, RangeField, Switch } from '../../components/ui/Field.jsx';
import { SupplyDemandChart } from '../../components/charts/SupplyDemandChart.jsx';
import {
  DEFAULT_PARAMS,
  equilibrium,
  explainParamChange,
  marketBase,
} from '../../utils/economics.js';
import { num } from '../../utils/format.js';

const SLIDERS = [
  { key: 'dIntercept', label: 'Hệ số chặn cầu (a)', min: 80, max: 160, step: 5, group: 'demand' },
  { key: 'dSlope', label: 'Độ dốc cầu (b)', min: 1, max: 5, step: 0.5, group: 'demand' },
  { key: 'sIntercept', label: 'Hệ số chặn cung (c)', min: 0, max: 70, step: 5, group: 'supply' },
  { key: 'sSlope', label: 'Độ dốc cung (d)', min: 1, max: 5, step: 0.5, group: 'supply' },
];

export function GraphLab() {
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [showSurplus, setShowSurplus] = useState(true);
  const [change, setChange] = useState(null);

  const eq = equilibrium(params);
  const base = marketBase(params);

  const narrative = useMemo(() => {
    if (!change) return 'Kéo thanh trượt hoặc nhập hệ số để xem điểm cân bằng dịch chuyển như thế nào.';
    return explainParamChange(change, change.prev, params);
  }, [change, params]);

  function updateParam(key, value) {
    const next = { ...params, [key]: Number(value) };
    setChange({ key, prev: params, delta: Number(value) - params[key] });
    setParams(next);
  }

  function reset() {
    setParams(DEFAULT_PARAMS);
    setChange(null);
  }

  return (
    <>
      <PageHeader
        eyebrow="Chương 2 · Cung – cầu"
        title="Phòng học đồ thị"
        sub="Thay đổi hàm cầu và hàm cung để quan sát giá cân bằng, sản lượng và thặng dư thay đổi ngay lập tức."
        actions={
          <div className="cluster">
            <Button variant="ghost" onClick={reset} icon={RotateCcw}>Đặt lại</Button>
            <Button variant="primary" to="/student/simulation" icon={SlidersHorizontal}>
              Mô phỏng chính sách
            </Button>
          </div>
        }
      />

      <div className="lab-grid">
        <div className="stack" style={{ gap: '1rem' }}>
          <Card className="chart-card">
            <div className="chart-card__head">
              <div>
                <h2 className="chart-card__title">Thị trường hàng hóa X</h2>
                <p className="chart-card__sub">
                  Qd = {num(params.dIntercept, 0)} − {num(params.dSlope)}P · Qs = {num(params.sIntercept, 0)} + {num(params.sSlope)}P
                </p>
              </div>
              <div className="eq-strip">
                <span className="eq-pill eq-pill--brand">P* <strong>{num(eq.P)}</strong></span>
                <span className="eq-pill eq-pill--gold">Q* <strong>{num(eq.Q)}</strong></span>
              </div>
            </div>

            <div className="chart-frame">
              <SupplyDemandChart
                params={params}
                showSurplus={showSurplus}
                ariaTitle={`Đồ thị cầu cung với P* bằng ${eq.P} và Q* bằng ${eq.Q}`}
              />
            </div>

            <div className="control-grid">
              <RangeField
                label={SLIDERS[0].label}
                value={params.dIntercept}
                min={SLIDERS[0].min}
                max={SLIDERS[0].max}
                step={SLIDERS[0].step}
                onChange={(v) => updateParam('dIntercept', v)}
                format={(v) => num(v, 0)}
              />
              <RangeField
                label={SLIDERS[2].label}
                value={params.sIntercept}
                min={SLIDERS[2].min}
                max={SLIDERS[2].max}
                step={SLIDERS[2].step}
                onChange={(v) => updateParam('sIntercept', v)}
                format={(v) => num(v, 0)}
              />
            </div>

            <div className="insight" style={{ marginTop: '1rem' }} aria-live="polite">
              <div className="insight__head">
                <Sparkles aria-hidden="true" /> Diễn giải thay đổi
              </div>
              {change ? <span><strong>{change.delta > 0 ? 'Tăng' : 'Giảm'} tham số {change.key}: </strong>{narrative}</span> : narrative}
            </div>

            <div className="readout-grid" style={{ marginTop: '1rem' }}>
              <div className="readout readout--highlight">
                <span className="readout__label">Giá cân bằng P*</span>
                <span className="readout__value">{num(eq.P)}</span>
              </div>
              <div className="readout readout--highlight">
                <span className="readout__label">Lượng cân bằng Q*</span>
                <span className="readout__value">{num(eq.Q)}</span>
              </div>
              <div className="readout">
                <span className="readout__label">|Ed| tại cân bằng</span>
                <span className="readout__value">{num(Math.abs(base.ed))}</span>
              </div>
              <div className="readout">
                <span className="readout__label">Es tại cân bằng</span>
                <span className="readout__value">{num(base.es)}</span>
              </div>
              <div className="readout">
                <span className="readout__label">Thặng dư tiêu dùng</span>
                <span className="readout__value">{num(base.cs, 0)}</span>
              </div>
              <div className="readout">
                <span className="readout__label">Thặng dư sản xuất</span>
                <span className="readout__value">{num(base.ps, 0)}</span>
              </div>
            </div>
          </Card>

          <Card className="card--pad">
            <CardHead title="Cách đọc đồ thị" sub="Ba câu hỏi nên tự đặt ra mỗi lần thay đổi tham số." icon={Info} />
            <div className="grid grid-3" style={{ marginTop: '0.9rem' }}>
              <div className="mini-note">
                <strong>Cầu dịch chuyển?</strong>
                <p>Thay đổi hệ số chặn a làm cả đường cầu dịch sang phải (a tăng) hoặc trái (a giảm).</p>
              </div>
              <div className="mini-note">
                <strong>Cung dịch chuyển?</strong>
                <p>Hệ số chặn c tăng làm cung tăng, đường cung dịch sang phải và P* giảm.</p>
              </div>
              <div className="mini-note">
                <strong>Độ dốc nói gì?</strong>
                <p>Độ dốc càng lớn, độ co giãn theo giá càng nhỏ tại cùng một điểm cân bằng.</p>
              </div>
            </div>
          </Card>
        </div>

        <aside className="lab-side">
          <Card className="card--pad">
            <CardHead title="Tham số hàm số" sub="Nhập trực tiếp hoặc dùng thanh trượt." icon={Equal} />
            <div className="stack" style={{ gap: '0.9rem', marginTop: '0.9rem' }}>
              {SLIDERS.map((slider) => (
                <div key={slider.key} className="param-row">
                  <div>
                    <span className={`param-row__tag param-row__tag--${slider.group}`}>
                      {slider.group === 'demand' ? 'Cầu' : 'Cung'}
                    </span>
                    <span className="param-row__label">{slider.label}</span>
                  </div>
                  <Input
                    type="number"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={params[slider.key]}
                    onChange={(e) => updateParam(slider.key, e.target.value)}
                    className="param-row__input"
                    aria-label={slider.label}
                  />
                </div>
              ))}
              <div className="between" style={{ paddingTop: '0.3rem', borderTop: '1px solid var(--line)' }}>
                <span className="small" style={{ paddingTop: '0.6rem' }}>Hiển thị vùng thặng dư</span>
                <Switch checked={showSurplus} onChange={setShowSurplus} label="" />
              </div>
            </div>
          </Card>

          <Card className="card--pad">
            <CardHead title="Điểm cân bằng hiện tại" icon={TrendingUp} />
            <dl className="kv-list" style={{ marginTop: '0.4rem' }}>
              <div><dt>Giá cân bằng P*</dt><dd>{num(eq.P)} nghìn đồng</dd></div>
              <div><dt>Lượng cân bằng Q*</dt><dd>{num(eq.Q)} sản phẩm</dd></div>
              <div><dt>Giá sẵn lòng trả tối đa</dt><dd>{num(base.demandPrice)}</dd></div>
              <div><dt>Giá tối thiểu người bán nhận</dt><dd>{num(Math.max(0, base.supplyPrice))}</dd></div>
              <div><dt>Tổng thặng dư</dt><dd>{num(base.total, 0)}</dd></div>
            </dl>
            <div className="alert alert--info" style={{ marginTop: '0.8rem' }}>
              <Info size={16} />
              <span>
                Đơn vị: giá tính bằng nghìn đồng, lượng tính bằng sản phẩm. Đây là mô hình tuyến tính
                đơn giản dùng cho mục đích học tập.
              </span>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
