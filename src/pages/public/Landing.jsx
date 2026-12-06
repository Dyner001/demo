import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  LineChart,
  SlidersHorizontal,
  ClipboardCheck,
  GraduationCap,
  Presentation,
  ShieldCheck,
  Check,
  BookOpen,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { RangeField } from '../../components/ui/Field.jsx';
import { SupplyDemandChart } from '../../components/charts/SupplyDemandChart.jsx';
import { equilibrium, marketBase } from '../../utils/economics.js';
import { num } from '../../utils/format.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathForRole } from '../../utils/paths.js';

const CHAPTERS = [
  {
    tag: 'Chương 2',
    title: 'Cầu, cung và cân bằng thị trường',
    text: 'Đọc được đường cầu – cung, tìm P* và Q*, hiểu vì sao đường dịch chuyển.',
    concepts: ['Hàm cầu & hàm cung', 'Điểm cân bằng E', 'Các yếu tố dịch chuyển'],
  },
  {
    tag: 'Chương 3',
    title: 'Độ co giãn của cầu và cung',
    text: 'Tính co giãn điểm, co giãn khoảng và nối với quyết định doanh thu.',
    concepts: ['Co giãn theo giá', 'Co giãn khoảng', 'Doanh thu & co giãn'],
  },
  {
    tag: 'Chương 4',
    title: 'Sự can thiệp của Nhà nước',
    text: 'Lượng hóa gánh nặng thuế, dư thừa – thiếu hụt và tổn thất vô ích.',
    concepts: ['Thặng dư CS & PS', 'Thuế, trợ cấp', 'Giá trần, giá sàn'],
  },
  {
    tag: 'Chương 10',
    title: 'Đo lường thu nhập quốc gia',
    text: 'Mở đầu kinh tế vĩ mô với GDP, GNP và các thành phần tổng cầu.',
    concepts: ['GDP và GNP', 'C + I + G + NX', 'Đo lường sản lượng'],
  },
];

export function Landing() {
  const { user } = useAuth();
  const [params, setParams] = useState({ dIntercept: 120, dSlope: 2, sIntercept: 20, sSlope: 3 });
  const eq = equilibrium(params);
  const base = marketBase(params);
  const ctaTo = user ? homePathForRole(user.role) : '/register';

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="hero__pill">
              <span className="hero__pill-tag">Mới</span>
              Phòng học tương tác cho Kinh tế vi mô &amp; vĩ mô
            </span>
            <h1>
              Hiểu kinh tế bằng cách <em>chạm</em> vào đường cung – cầu.
            </h1>
            <p className="hero__lead">
              Kéo thanh trượt, quan sát giá cân bằng thay đổi, chạy mô phỏng thuế và giá trần — rồi
              kiểm tra hiểu bài bằng những bài tập có lời giải từng bước.
            </p>
            <div className="hero__actions">
              <Button variant="primary" size="lg" to={ctaTo} icon={Sparkles}>
                {user ? 'Vào lớp học của tôi' : 'Bắt đầu học miễn phí'}
              </Button>
              <Button variant="secondary" size="lg" to="/preview" icon={BookOpen}>
                Xem thử bài học
              </Button>
            </div>
            <div className="hero__proof">
              <div className="avatar-stack" aria-hidden="true">
                <span className="avatar avatar--c3">MA</span>
                <span className="avatar avatar--c2">QB</span>
                <span className="avatar avatar--c4">CT</span>
                <span className="avatar avatar--c1">GH</span>
              </div>
              <p className="hero__proof-text">
                <strong>Đang dùng trong lớp KTVM-01 và KTVM-02</strong>
                Đồng bộ với slide bài giảng Chương 1–4 và Chương 10.
              </p>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero-card">
              <div className="hero-card__head">
                <div>
                  <div className="hero-card__eyebrow">Thị trường gạo · đồ thị sống</div>
                  <div className="hero-card__title">Cân bằng cung – cầu</div>
                </div>
                <span className="live-dot">Tương tác</span>
              </div>
              <SupplyDemandChart
                params={params}
                showSurplus
                ariaTitle={`Đồ thị cân bằng thị trường gạo với P* bằng ${eq.P} và Q* bằng ${eq.Q}`}
              />
              <div className="hero-card__controls">
                <RangeField
                  label="Nhu cầu thị trường"
                  value={params.dIntercept}
                  min={80}
                  max={160}
                  step={5}
                  onChange={(value) => setParams((p) => ({ ...p, dIntercept: value }))}
                  format={(v) => num(v, 0)}
                  unit="đơn vị"
                />
                <RangeField
                  label="Điều kiện cung"
                  value={params.sIntercept}
                  min={0}
                  max={60}
                  step={5}
                  onChange={(value) => setParams((p) => ({ ...p, sIntercept: value }))}
                  format={(v) => num(v, 0)}
                  unit="đơn vị"
                />
              </div>
              <div className="hero-card__foot">
                <div className="eq-strip">
                  <span className="eq-pill eq-pill--brand">
                    P* <strong>{num(eq.P)}</strong>
                  </span>
                  <span className="eq-pill eq-pill--gold">
                    Q* <strong>{num(eq.Q)}</strong>
                  </span>
                </div>
                <span className="tiny muted">Thay đổi thanh trượt để xem điểm cân bằng dịch chuyển.</span>
              </div>
            </div>
            <div className="hero-float hero-float--top" aria-hidden="true">
              <span className="hero-float__icon">
                <TrendingUp />
              </span>
              <span>
                Cầu tăng
                <strong>P* và Q* cùng tăng</strong>
              </span>
            </div>
            <div className="hero-float hero-float--bottom" aria-hidden="true">
              <span className="hero-float__icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent-strong)' }}>
                <SlidersHorizontal />
              </span>
              <span>
                Thặng dư xã hội
                <strong>≈ {num(base.total, 0)} đơn vị</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section" id="tinh-nang">
        <div className="container">
          <div className="section-intro">
            <span className="eyebrow">Vì sao EconPlay</span>
            <h2>Ba cách để biến lý thuyết thành trải nghiệm</h2>
            <p>
              Thay vì học thuộc đồ thị, sinh viên thao tác trực tiếp với mô hình, thấy hệ quả và
              luyện tập ngay trên cùng một nền tảng.
            </p>
          </div>
          <div className="feature-grid">
            <article className="card card--pad feature-card">
              <span className="icon-tile">
                <LineChart />
              </span>
              <h3>Đồ thị cung – cầu sống</h3>
              <p>
                Điều chỉnh hệ số hàm cầu, hàm cung bằng thanh trượt. P* và Q* cập nhật tức thì, kèm
                giải thích ngắn vì sao điểm cân bằng dịch chuyển.
              </p>
              <span className="feature-card__tag">
                <Check size={13} /> Có chỉ số co giãn và thặng dư
              </span>
            </article>
            <article className="card card--pad feature-card">
              <span className="icon-tile icon-tile--gold">
                <SlidersHorizontal />
              </span>
              <h3>Mô phỏng chính sách</h3>
              <p>
                Chọn thuế, trợ cấp, giá trần hoặc giá sàn và nhập mức tác động. So sánh trước – sau,
                thấy gánh nặng thuế và tổn thất vô ích.
              </p>
              <span className="feature-card__tag">
                <Check size={13} /> Giả định mô hình được ghi rõ
              </span>
            </article>
            <article className="card card--pad feature-card">
              <span className="icon-tile icon-tile--blue">
                <ClipboardCheck />
              </span>
              <h3>Bài tập có lời giải</h3>
              <p>
                Tự luận ngắn và trắc nghiệm, tự chấm ngay khi nộp. Xem lời giải từng bước, trạng thái
                chờ nhận xét và phản hồi của giảng viên.
              </p>
              <span className="feature-card__tag">
                <Check size={13} /> Lưu tiến độ và điểm số
              </span>
            </article>
          </div>
        </div>
      </section>

      <section className="home-section home-section--paper">
        <div className="container">
          <div className="section-intro">
            <span className="eyebrow">Cách học</span>
            <h2>Ba bước cho một buổi tự học hiệu quả</h2>
            <p>Mỗi chủ đề đều đi theo cùng một nhịp: quan sát – thay đổi – kiểm tra.</p>
          </div>
          <div className="steps">
            <article className="step">
              <div className="step__num">01</div>
              <h3>Chọn chủ đề đang học</h3>
              <p>Bắt đầu từ chương trên lớp. Xem tóm tắt khái niệm và mục tiêu học tập trước khi thao tác.</p>
            </article>
            <article className="step">
              <div className="step__num">02</div>
              <h3>Thay đổi tham số &amp; chính sách</h3>
              <p>Kéo thanh trượt hoặc chọn mức thuế, giá trần. Đồ thị và các chỉ số phản hồi ngay lập tức.</p>
            </article>
            <article className="step">
              <div className="step__num">03</div>
              <h3>Làm bài và xem lời giải</h3>
              <p>Nộp bài tập, nhận điểm tự động cùng lời giải từng bước, sau đó đọc nhận xét của giảng viên.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-section" id="chuong-trinh">
        <div className="container">
          <div className="section-intro">
            <span className="eyebrow">Bám sát chương trình</span>
            <h2>Nội dung lấy từ bài giảng trên lớp</h2>
            <p>
              Các chủ đề, khái niệm và bài tập mẫu được biên soạn theo slide Kinh tế vi mô và giáo
              trình Kinh tế học vĩ mô.
            </p>
          </div>
          <div className="course-grid">
            {CHAPTERS.map((chapter) => (
              <Link className="course-card" to="/preview" key={chapter.title}>
                <div className="course-card__top">
                  <span className="course-card__chapter">{chapter.tag}</span>
                  <span className="badge badge--brand">{chapter.tag === 'Chương 10' ? 'Vĩ mô' : 'Vi mô'}</span>
                </div>
                <h3>{chapter.title}</h3>
                <p>{chapter.text}</p>
                <ul className="course-card__list">
                  {chapter.concepts.map((concept) => (
                    <li key={concept}>{concept}</li>
                  ))}
                </ul>
                <span className="course-card__foot">
                  Xem trước bài học <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section--paper" id="vai-tro">
        <div className="container">
          <div className="section-intro">
            <span className="eyebrow">Dành cho ai</span>
            <h2>Một nền tảng, ba góc nhìn</h2>
            <p>Mỗi vai trò có không gian làm việc riêng, dữ liệu liên thông từ lớp học đến bài chấm.</p>
          </div>
          <div className="roles-grid">
            <article className="role-card role-card--dark">
              <span className="icon-tile">
                <GraduationCap />
              </span>
              <h3>Sinh viên</h3>
              <p>Theo dõi tiến độ, thử nghiệm mô hình và luyện tập theo đúng chương đang học.</p>
              <ul className="role-card__list">
                <li><Check size={14} /> Dashboard tiến độ và điểm số</li>
                <li><Check size={14} /> Đồ thị và mô phỏng chính sách</li>
                <li><Check size={14} /> Bài tập tự chấm, lời giải từng bước</li>
              </ul>
            </article>
            <article className="role-card">
              <span className="icon-tile icon-tile--gold">
                <Presentation />
              </span>
              <h3>Giảng viên</h3>
              <p>Chuẩn bị học liệu trực quan, giao bài và chấm điểm với phản hồi rõ ràng.</p>
              <ul className="role-card__list">
                <li><Check size={14} /> Quản lý chủ đề và khái niệm</li>
                <li><Check size={14} /> Dựng đồ thị, cấu hình mô phỏng</li>
                <li><Check size={14} /> Tạo đề, chấm bài theo tiêu chí</li>
              </ul>
            </article>
            <article className="role-card">
              <span className="icon-tile icon-tile--blue">
                <ShieldCheck />
              </span>
              <h3>Quản trị viên</h3>
              <p>Giữ hệ thống gọn gàng: tài khoản, lớp học, vai trò và cấu hình học kỳ.</p>
              <ul className="role-card__list">
                <li><Check size={14} /> Dashboard toàn hệ thống</li>
                <li><Check size={14} /> Quản lý người dùng và phân quyền</li>
                <li><Check size={14} /> Cấu hình chủ đề, tham số môn học</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="cta-band">
            <div className="cta-band__text">
              <span className="eyebrow" style={{ color: '#e3bd6f' }}>Bắt đầu ngay</span>
              <h2>Buổi học tiếp theo bắt đầu từ một câu hỏi.</h2>
              <p>
                Tạo tài khoản demo để lưu tiến độ, nộp bài và nhận phản hồi — hoặc xem thử đồ thị
                trước khi quyết định.
              </p>
            </div>
            <div className="cta-band__actions">
              <Button variant="primary" size="lg" to={ctaTo} icon={ArrowRight}>
                {user ? 'Vào lớp học' : 'Tạo tài khoản sinh viên'}
              </Button>
              <Button variant="ghost" size="lg" to="/login" style={{ color: '#fff' }}>
                Đăng nhập tài khoản demo
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
