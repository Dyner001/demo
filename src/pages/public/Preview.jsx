import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Lock, Target, Sparkles, GraduationCap } from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { Card, CardHead } from '../../components/ui/Card.jsx';
import { RangeField } from '../../components/ui/Field.jsx';
import { SupplyDemandChart } from '../../components/charts/SupplyDemandChart.jsx';
import { equilibrium, marketBase, describeMarket } from '../../utils/economics.js';
import { num } from '../../utils/format.js';
import { seedConcepts, seedTopics } from '../../data/seed.js';

const topic = seedTopics.find((t) => t.id === 't2');
const concepts = seedConcepts.filter((c) => c.topicId === 't2');

export function Preview() {
  const [params, setParams] = useState({ dIntercept: 120, dSlope: 2, sIntercept: 20, sSlope: 3 });
  const eq = equilibrium(params);
  const base = marketBase(params);
  const market = describeMarket(params);

  return (
    <>
      <section className="preview-hero">
        <div className="container preview-hero__inner">
          <div>
            <span className="eyebrow">Xem thử công khai · Chương 2</span>
            <h1>Cầu, cung và cân bằng thị trường</h1>
            <p>
              Đây là một phần bài học thật trong EconPlay. Kéo thanh trượt để thấy điểm cân bằng dịch
              chuyển — không cần đăng nhập.
            </p>
          </div>
          <div className="cluster">
            <Button variant="primary" to="/register" icon={ArrowRight}>
              Tạo tài khoản để lưu tiến độ
            </Button>
            <Button variant="ghost" to="/login" style={{ color: '#fff' }}>
              Đăng nhập
            </Button>
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingTop: '1.75rem', paddingBottom: '3rem' }}>
        <div className="preview-grid">
          <div className="stack" style={{ gap: '1.25rem' }}>
            <Card className="chart-card">
              <div className="chart-card__head">
                <div>
                  <h2 className="chart-card__title">Đồ thị tương tác · Thị trường gạo</h2>
                  <p className="chart-card__sub">
                    Qd = {params.dIntercept} − {params.dSlope}P · Qs = {params.sIntercept} + {params.sSlope}P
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
                  showSurplus
                  ariaTitle={`Đồ thị minh họa cân bằng thị trường gạo tại P* ${eq.P} và Q* ${eq.Q}`}
                />
              </div>
              <div className="control-grid">
                <RangeField
                  label="Cầu thị trường (a)"
                  value={params.dIntercept}
                  min={80}
                  max={160}
                  step={5}
                  onChange={(value) => setParams((p) => ({ ...p, dIntercept: value }))}
                  format={(v) => num(v, 0)}
                />
                <RangeField
                  label="Cung thị trường (c)"
                  value={params.sIntercept}
                  min={0}
                  max={60}
                  step={5}
                  onChange={(value) => setParams((p) => ({ ...p, sIntercept: value }))}
                  format={(v) => num(v, 0)}
                />
              </div>
              <div className="insight" style={{ marginTop: '1rem' }}>
                <div className="insight__head">
                  <Sparkles aria-hidden="true" /> Đọc đồ thị
                </div>
                {market.points[0]} Hiện tại |Ed| ≈ {Math.abs(base.ed)}, CS ≈ {num(base.cs, 0)}, PS ≈{' '}
                {num(base.ps, 0)}.
              </div>
            </Card>

            <Card className="card--pad">
              <div className="lesson-block">
                <span className="eyebrow">Lý thuyết trọng tâm</span>
                <h3>
                  <BookOpen aria-hidden="true" /> 1. Cầu thị trường
                </h3>
                <p>
                  Cầu mô tả số lượng hàng hóa người tiêu dùng sẵn lòng mua ở các mức giá khác nhau
                  trong một thời gian nhất định, khi các yếu tố khác không đổi. Quy luật cầu cho thấy
                  giá tăng thì lượng cầu giảm.
                </p>
                <div className="formula-box">
                  Hàm cầu tuyến tính: <b>Qd = a − bP</b> (b &gt; 0)
                  <br />
                  Với a = {params.dIntercept}, b = {params.dSlope}
                </div>
                <p className="lesson-quote">
                  “Thay đổi giá làm di chuyển dọc đường cầu; thay đổi thu nhập hay thị hiếu làm đường
                  cầu dịch chuyển.”
                </p>
                <h3 style={{ marginTop: '0.5rem' }}>
                  <BookOpen aria-hidden="true" /> 2. Cung thị trường
                </h3>
                <p>
                  Cung mô tả số lượng hàng hóa người bán sẵn lòng cung ứng ở mỗi mức giá. Khi giá tăng,
                  người sản xuất có động lực bán nhiều hơn nên đường cung dốc lên.
                </p>
                <div className="formula-box">
                  Hàm cung tuyến tính: <b>Qs = c + dP</b> (d &gt; 0)
                  <br />
                  Với c = {params.sIntercept}, d = {params.sSlope}
                </div>
                <h3 style={{ marginTop: '0.5rem' }}>
                  <BookOpen aria-hidden="true" /> 3. Cân bằng thị trường
                </h3>
                <p>
                  Cân bằng xảy ra khi lượng cung bằng lượng cầu. Giải phương trình Qd = Qs cho ta giá
                  cân bằng P* và sản lượng cân bằng Q*. Tại điểm này, không có áp lực điều chỉnh giá.
                </p>
                <div className="formula-box">
                  Qd = Qs ⇒ {params.dIntercept} − {params.dSlope}P = {params.sIntercept} + {params.sSlope}P
                  <br />
                  ⇒ <b>P* = {num(eq.P)}</b> và <b>Q* = {num(eq.Q)}</b>
                </div>
              </div>
            </Card>

            <div className="preview-locked">
              <div className="preview-locked__content" aria-hidden="true">
                <div className="question-card" style={{ border: 0 }}>
                  <div className="question-card__head">
                    <span className="q-number">1</span>
                    <p className="question-card__prompt">
                      Cho hàm cầu Qd = 120 − 2P và hàm cung Qs = 20 + 3P. Hãy xác định giá và sản lượng
                      cân bằng, sau đó tính độ co giãn của cầu tại điểm cân bằng.
                    </p>
                    <span className="q-type">Tự luận</span>
                  </div>
                  <div className="options">
                    <div className="option">Nhập đáp án P* và Q* của bạn…</div>
                    <div className="option">Trình bày các bước tính co giãn…</div>
                  </div>
                </div>
              </div>
              <div className="preview-locked__overlay">
                <div className="preview-locked__box">
                  <Lock aria-hidden="true" />
                  <strong>Bài tập mẫu dành cho tài khoản sinh viên</strong>
                  <p>Đăng nhập hoặc tạo tài khoản demo để làm bài, xem lời giải từng bước và lưu kết quả.</p>
                  <div className="cluster" style={{ justifyContent: 'center' }}>
                    <Button size="sm" variant="primary" to="/register">
                      Tạo tài khoản
                    </Button>
                    <Button size="sm" variant="secondary" to="/login">
                      Đăng nhập
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="stack" style={{ gap: '1rem' }}>
            <Card className="card--pad">
              <CardHead title="Mục tiêu bài học" sub={topic?.description} />
              <ul className="role-card__list">
                <li><Check size={15} /> Đọc được đường cầu và đường cung từ hàm số.</li>
                <li><Check size={15} /> Xác định P* và Q* bằng điều kiện Qd = Qs.</li>
                <li><Check size={15} /> Giải thích sự dịch chuyển của điểm cân bằng.</li>
                <li><Check size={15} /> Tính thặng dư tiêu dùng và sản xuất cơ bản.</li>
              </ul>
            </Card>

            <Card className="card--pad">
              <CardHead title="Khái niệm chính" sub="Trích từ chủ đề Chương 2" />
              <div className="stack" style={{ gap: '0.75rem' }}>
                {concepts.map((concept) => (
                  <div key={concept.id}>
                    <div className="strong" style={{ fontSize: '0.88rem' }}>
                      {concept.title}
                    </div>
                    <div className="small muted">{concept.summary}</div>
                    {concept.formula ? <span className="formula">{concept.formula}</span> : null}
                  </div>
                ))}
              </div>
            </Card>

            <Card
              className="card--pad"
              style={{
                background:
                  'radial-gradient(400px 220px at 100% 0%, rgba(201,138,36,.18), transparent 60%), var(--brand-ink)',
                color: '#fff',
                borderColor: 'var(--brand-ink)',
              }}
            >
              <span className="eyebrow" style={{ color: '#e3bd6f' }}>Sẵn sàng học tiếp?</span>
              <h3 style={{ color: '#fff', marginTop: '0.4rem', fontSize: '1.1rem' }}>
                Lưu tiến độ, làm bài và nhận phản hồi
              </h3>
              <p style={{ color: 'rgba(255,255,255,.62)', fontSize: '0.84rem', marginTop: '0.4rem' }}>
                Tài khoản demo miễn phí, dữ liệu mẫu có sẵn để bạn thử ngay mọi vai trò.
              </p>
              <div className="stack" style={{ gap: '0.5rem', marginTop: '1rem' }}>
                <Button variant="primary" to="/register" icon={GraduationCap} block>
                  Tạo tài khoản sinh viên
                </Button>
                <Button
                  variant="ghost"
                  to="/login"
                  block
                  style={{ color: 'rgba(255,255,255,.85)' }}
                >
                  Đã có tài khoản? Đăng nhập
                </Button>
              </div>
            </Card>

            <div className="alert alert--info">
              <Target size={17} aria-hidden="true" />
              <span>
                Trang này dùng đúng dữ liệu mẫu của lớp KTVM-01. Khi đăng nhập, đồ thị có thêm phần
                lưu cấu hình, mô phỏng và bài tập tương ứng.
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
