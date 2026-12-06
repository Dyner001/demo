import { useId } from 'react';
import { marketBase, qdAt, qsAt, simulatePolicy, POLICY_META } from '../../utils/economics.js';
import { num } from '../../utils/format.js';

const W = 680;
const H = 420;
const M = { top: 26, right: 24, bottom: 46, left: 58 };

const niceMax = (value) => {
  if (!Number.isFinite(value) || value <= 0) return 10;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const n = value / base;
  const step = n <= 1.2 ? 1.2 : n <= 2 ? 2 : n <= 3 ? 3 : n <= 5 ? 5 : n <= 8 ? 8 : 10;
  return Math.ceil(step * base);
};

const linePoints = (params, { shifted = 0, kind = 'd', axisMaxQ, axisMaxP }) => {
  const intercept = kind === 'd' ? params.dIntercept : params.sIntercept + shifted;
  const slope = kind === 'd' ? params.dSlope : params.sSlope;
  if (kind === 'd') {
    const topP = Math.min(axisMaxP, intercept / slope);
    const bottomQ = Math.min(axisMaxQ, Math.max(0, intercept));
    const bottomP = (intercept - bottomQ) / slope;
    return [
      { q: 0, p: topP },
      { q: bottomQ, p: Math.max(0, bottomP) },
    ];
  }
  const startQ = Math.max(0, intercept);
  const startP = (startQ - intercept) / slope;
  const endQ = Math.min(axisMaxQ, intercept + slope * axisMaxP);
  const endP = (endQ - intercept) / slope;
  return [
    { q: startQ, p: Math.min(axisMaxP, Math.max(0, startP)) },
    { q: endQ, p: Math.min(axisMaxP, Math.max(0, endP)) },
  ];
};

export function SupplyDemandChart({
  params,
  policy = null,
  showSurplus = false,
  ariaTitle = 'Đồ thị cung cầu',
  compact = false,
}) {
  const rawId = useId();
  const clipId = `sd-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const base = marketBase(params);
  const result = simulatePolicy(params, policy);
  const after = result.after;
  const copy = { ...params };

  let maxQ = Math.max(copy.dIntercept, base.Q * 1.18);
  let maxP = Math.max(copy.dIntercept / copy.dSlope, base.P * 1.22);
  if (after) {
    maxQ = Math.max(maxQ, after.quantity * 1.15, qdAt(copy, after.priceConsumer) * 1.05);
    maxP = Math.max(maxP, after.priceConsumer * 1.15, after.priceProducer * 1.08);
  }
  if (policy && (policy.type === 'ceiling' || policy.type === 'floor')) {
    maxP = Math.max(maxP, Number(policy.value) * 1.15);
    maxQ = Math.max(maxQ, qdAt(copy, Number(policy.value)) * 1.05, qsAt(copy, Number(policy.value)) * 1.05);
  }
  const axisMaxQ = niceMax(maxQ);
  const axisMaxP = niceMax(maxP);

  const plotW = W - M.left - M.right;
  const plotH = H - M.top - M.bottom;
  const x = (q) => M.left + (Math.max(0, q) / axisMaxQ) * plotW;
  const y = (p) => M.top + plotH - (Math.max(0, p) / axisMaxP) * plotH;

  const demand = linePoints(copy, { kind: 'd', axisMaxQ, axisMaxP });
  const supply = linePoints(copy, { kind: 's', axisMaxQ, axisMaxP });
  const shiftOffset =
    after && policy && policy.type === 'tax'
      ? -copy.sSlope * Number(policy.value)
      : after && policy && policy.type === 'subsidy'
        ? copy.sSlope * Number(policy.value)
        : null;
  const shifted = shiftOffset != null ? linePoints(copy, { kind: 's', shifted: shiftOffset, axisMaxQ, axisMaxP }) : null;

  const tickCount = 5;
  const qTicks = Array.from({ length: tickCount + 1 }, (_, i) => (axisMaxQ / tickCount) * i);
  const pTicks = Array.from({ length: tickCount + 1 }, (_, i) => (axisMaxP / tickCount) * i);

  const demandLabel = demand[1];
  const supplyLabel = supply[1];
  const eqX = x(base.P ? base.Q : 0);
  const eqY = y(base.P);
  const labelAnchorEnd = base.Q > axisMaxQ * 0.72;

  const surplusCs = showSurplus
    ? `${x(0)},${y(base.demandPrice)} ${x(base.Q)},${y(base.P)} ${x(0)},${y(base.P)}`
    : null;
  const supplyFloor = Math.max(0, base.supplyPrice);
  const surplusPs = showSurplus
    ? `${x(0)},${y(supplyFloor)} ${x(base.Q)},${y(base.P)} ${x(0)},${y(base.P)}`
    : null;

  const policyType = policy?.type;
  const policyValue = Number(policy?.value);
  const hasBindingPolicy = Boolean(after);

  const renderWedge = () => {
    if (!hasBindingPolicy || !['tax', 'subsidy'].includes(policyType)) return null;
    const q = after.quantity;
    const pc = after.priceConsumer;
    const ps = after.priceProducer;
    const labelX = x(q) + (x(q) > W * 0.72 ? -12 : 12);
    const anchor = x(q) > W * 0.72 ? 'end' : 'start';
    return (
      <g>
        <line className="policy-line" x1={x(q)} y1={y(pc)} x2={x(q)} y2={y(ps)} />
        <line className="wedge" x1={x(q) - 5} y1={y(pc)} x2={x(q) + 5} y2={y(pc)} />
        <line className="wedge" x1={x(q) - 5} y1={y(ps)} x2={x(q) + 5} y2={y(ps)} />
        <circle cx={x(q)} cy={y(pc)} r="3.5" fill="var(--curve-policy)" />
        <text className="wedge-label" x={labelX} y={(y(pc) + y(ps)) / 2 + 3} textAnchor={anchor}>
          {policyType === 'tax' ? 't' : 's'} = {num(policyValue)}
        </text>
        <text x={x(q) + (anchor === 'end' ? -8 : 8)} y={y(pc) - 7} textAnchor={anchor} className="wedge-label">
          P_D {num(pc)}
        </text>
        <text x={x(q) + (anchor === 'end' ? -8 : 8)} y={y(ps) + 14} textAnchor={anchor} className="wedge-label">
          P_S {num(ps)}
        </text>
      </g>
    );
  };

  const renderPriceControl = () => {
    if (!hasBindingPolicy || !['ceiling', 'floor'].includes(policyType)) return null;
    const p = policyValue;
    const gapValue = policyType === 'ceiling' ? after.shortage : after.surplus;
    const qLow = policyType === 'ceiling' ? after.supplyAtCeiling : after.demandAtFloor;
    const qHigh = policyType === 'ceiling' ? after.demandAtCeiling : after.supplyAtFloor;
    const labelY = Math.max(M.top + 12, y(p) - 10);
    return (
      <g>
        <line className="policy-line" x1={M.left} y1={y(p)} x2={W - M.right} y2={y(p)} />
        <text className="policy-label" x={W - M.right} y={y(p) - 8} textAnchor="end">
          {policyType === 'ceiling' ? 'Giá trần' : 'Giá sàn'} = {num(p)}
        </text>
        <line className="gap-line" x1={x(qLow)} y1={y(p)} x2={x(qHigh)} y2={y(p)} />
        <line className="gap-line" x1={x(qLow)} y1={y(p) - 5} x2={x(qLow)} y2={y(p) + 5} />
        <line className="gap-line" x1={x(qHigh)} y1={y(p) - 5} x2={x(qHigh)} y2={y(p) + 5} />
        <text className="gap-label" x={(x(qLow) + x(qHigh)) / 2} y={labelY} textAnchor="middle">
          {policyType === 'ceiling' ? 'Thiếu hụt' : 'Dư thừa'} {num(gapValue)}
        </text>
        <circle cx={x(qLow)} cy={y(p)} r="3.2" fill="var(--curve-policy)" />
        <circle cx={x(qHigh)} cy={y(p)} r="3.2" fill="var(--curve-policy)" />
      </g>
    );
  };

  return (
    <figure className="chart-figure">
      <svg
        className="sd-chart"
        viewBox={`0 0 ${W} ${compact ? 380 : H}`}
        role="img"
        aria-labelledby={`${clipId}-title`}
      >
        <title id={`${clipId}-title`}>{ariaTitle}</title>
        <desc>
          {`Đường cầu và đường cung cắt nhau tại Q bằng ${base.Q} và P bằng ${base.P}.`}
          {after ? ` Sau chính sách, sản lượng giao dịch còn ${after.quantity}.` : ''}
        </desc>
        <defs>
          <clipPath id={clipId}>
            <rect x={M.left} y={M.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {qTicks.map((tick, index) => (
          <g key={`q-${index}`}>
            <line className="grid-line" x1={x(tick)} y1={M.top} x2={x(tick)} y2={M.top + plotH} />
            <text className="axis-tick" x={x(tick)} y={M.top + plotH + 18} textAnchor="middle">
              {num(tick, 0)}
            </text>
          </g>
        ))}
        {pTicks.map((tick, index) => (
          <g key={`p-${index}`}>
            <line className="grid-line" x1={M.left} y1={y(tick)} x2={M.left + plotW} y2={y(tick)} />
            <text className="axis-tick" x={M.left - 10} y={y(tick) + 3.5} textAnchor="end">
              {num(tick, 0)}
            </text>
          </g>
        ))}

        <line className="axis-line" x1={M.left} y1={M.top} x2={M.left} y2={M.top + plotH} />
        <line className="axis-line" x1={M.left} y1={M.top + plotH} x2={M.left + plotW} y2={M.top + plotH} />
        <text className="axis-label" x={M.left + plotW} y={H - 10} textAnchor="end">
          Sản lượng Q
        </text>
        <text className="axis-label" x={14} y={M.top + 4} transform={`rotate(-90 14 ${M.top + 4})`} textAnchor="end">
          Giá P
        </text>

        <g clipPath={`url(#${clipId})`}>
          {showSurplus ? (
            <>
              <polygon className="surplus-cs" points={surplusCs} />
              <polygon className="surplus-ps" points={surplusPs} />
              <text x={x(base.Q * 0.3)} y={y((base.demandPrice + base.P) / 2)} className="axis-caption" fontSize="11">
                CS
              </text>
              <text x={x(base.Q * 0.3)} y={y((base.P + supplyFloor) / 2 + 1)} className="axis-caption" fontSize="11">
                PS
              </text>
            </>
          ) : null}

          <line className="eq-guide" x1={x(base.Q)} y1={y(base.P)} x2={x(base.Q)} y2={y(0)} />
          <line className="eq-guide" x1={x(0)} y1={y(base.P)} x2={x(base.Q)} y2={y(base.P)} />

          <line
            className="curve curve--d"
            x1={x(demand[0].q)}
            y1={y(demand[0].p)}
            x2={x(demand[1].q)}
            y2={y(demand[1].p)}
          />
          <line
            className="curve curve--s"
            x1={x(supply[0].q)}
            y1={y(supply[0].p)}
            x2={x(supply[1].q)}
            y2={y(supply[1].p)}
          />
          {shifted ? (
            <line
              className="curve curve--s curve--shift"
              x1={x(shifted[0].q)}
              y1={y(shifted[0].p)}
              x2={x(shifted[1].q)}
              y2={y(shifted[1].p)}
            />
          ) : null}

          {hasBindingPolicy && after ? (
            <circle
              cx={x(after.quantity)}
              cy={y(policyType === 'tax' || policyType === 'subsidy' ? after.priceConsumer : policyValue)}
              r="4"
              fill="#fff"
              stroke="var(--curve-policy)"
              strokeWidth="2.5"
            />
          ) : null}

          <circle className="eq-halo" cx={eqX} cy={eqY} r="12" />
          <circle className="eq-dot" cx={eqX} cy={eqY} r="5" />

          {renderWedge()}
          {renderPriceControl()}
        </g>

        <g>
          <text
            className="curve-label"
            x={x(demandLabel.q) + 8}
            y={y(demandLabel.p) + 4}
            fill="var(--curve-demand)"
            textAnchor={demandLabel.q > axisMaxQ * 0.85 ? 'end' : 'start'}
            dx={demandLabel.q > axisMaxQ * 0.85 ? -4 : 0}
          >
            D
          </text>
          <text
            className="curve-label"
            x={x(supplyLabel.q) - 10}
            y={y(supplyLabel.p) - 8}
            fill="var(--curve-supply)"
            textAnchor="end"
          >
            S
          </text>
          {shifted ? (
            <text
              className="curve-label"
              x={x(shifted[1].q) - 10}
              y={y(shifted[1].p) + 16}
              fill="var(--curve-supply)"
              textAnchor="end"
              opacity="0.8"
            >
              {policyType === 'tax' ? "S′" : "S′"}
            </text>
          ) : null}

          <g transform={`translate(${labelAnchorEnd ? eqX - 14 : eqX + 12}, ${eqY - 30})`}>
            <rect
              className="eq-label-bg"
              x={labelAnchorEnd ? -104 : 0}
              y="0"
              width="104"
              height="22"
              rx="6"
            />
            <text className="eq-label" x={labelAnchorEnd ? -96 : 8} y="15">
              E ({num(base.Q)}; {num(base.P)})
            </text>
          </g>
        </g>
      </svg>
      <figcaption className="chart-legend">
        <span className="chart-legend__item">
          <span className="chart-legend__swatch" /> Đường cầu (D)
        </span>
        <span className="chart-legend__item">
          <span className="chart-legend__swatch chart-legend__swatch--s" /> Đường cung (S)
        </span>
        {shifted ? (
          <span className="chart-legend__item">
            <span className="chart-legend__swatch chart-legend__swatch--s" style={{ opacity: 0.6 }} /> Cung sau chính sách (S′)
          </span>
        ) : null}
        <span className="chart-legend__item">
          <span className="chart-legend__swatch chart-legend__swatch--eq" /> Điểm cân bằng
        </span>
        {policy && POLICY_META[policy.type] ? (
          <span className="chart-legend__item">
            <span className="chart-legend__swatch chart-legend__swatch--policy" /> {POLICY_META[policy.type].short}
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
