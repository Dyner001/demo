import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Clock,
  LineChart,
  Music2,
  PlayCircle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathForRole } from '../../utils/paths.js';

const BASE = import.meta.env.BASE_URL;
const VIDEO_SRC = `${BASE}video/cung-cau-20s.mp4`;
const POSTER_SRC = `${BASE}video/poster.webp`;

const SCENES = [
  {
    time: '0 – 5s',
    title: 'Chợ cam giờ cao điểm',
    text: 'Quầy cam giữa chợ Việt, biển giá 20.000 đ/kg. Khách xách giỏ lần lượt ghé quầy, camera đẩy dần vào.',
  },
  {
    time: '5 – 10s',
    title: 'Giá giảm còn 10.000 đ/kg',
    text: 'Biển giá đổi sang 10.000 đ/kg, nhiều khách ùa vào chọn cam hơn. Mũi tên xanh “Lượng cầu tăng” trồi lên trong khi các sọt cam vơi nhanh.',
  },
  {
    time: '10 – 15s',
    title: 'Đồ thị cung – cầu hiện ra',
    text: 'Bảng đồ thị 3D bay lên giữa trời: trục Giá (P) và trục Lượng (Q). Đường cầu xanh dốc xuống, đường cung cam dốc lên, giao nhau tại điểm cân bằng phát sáng.',
  },
  {
    time: '15 – 20s',
    title: 'Chốt khái niệm',
    text: 'Camera lao vào điểm cân bằng rồi lùi ra: đồ thị ở tiền cảnh, chợ cam ở hậu cảnh và thông điệp “Giá cân bằng xuất hiện khi lượng cung bằng lượng cầu.”',
  },
];

export function VideoLesson() {
  const { user } = useAuth();
  const ctaTo = user ? homePathForRole(user.role) : '/register';

  return (
    <>
      <section className="preview-hero">
        <div className="container preview-hero__inner">
          <div>
            <span className="eyebrow">Video bài học · Chương 2</span>
            <h1>Cung – cầu và giá cân bằng trong 20 giây</h1>
            <p>
              Một đoạn phim 3D ngắn dẫn từ quầy cam ngoài chợ đến đồ thị cân bằng thị trường: giá giảm
              thì lượng cầu tăng, và điểm cân bằng xuất hiện khi lượng cung bằng lượng cầu.
            </p>
          </div>
          <div className="cluster">
            <Button variant="primary" to="/preview" icon={BookOpen}>
              Xem thử đồ thị tương tác
            </Button>
            <Button variant="ghost" to={ctaTo} style={{ color: '#fff' }}>
              {user ? 'Vào lớp học' : 'Tạo tài khoản'}
            </Button>
          </div>
        </div>
      </section>

      <div className="container video-page">
        <div className="video-stage">
          <div className="video-stage__frame">
            <video
              controls
              playsInline
              preload="metadata"
              poster={POSTER_SRC}
              aria-label="Video 3D 20 giây minh họa cung, cầu và điểm cân bằng thị trường"
            >
              <source src={VIDEO_SRC} type="video/mp4" />
              Trình duyệt của bạn không hỗ trợ phát video.{' '}
              <a href={VIDEO_SRC}>Tải video MP4 để xem trực tiếp.</a>
            </video>
          </div>
          <div className="video-meta">
            <span className="video-chip"><Clock size={14} /> 20 giây</span>
            <span className="video-chip"><PlayCircle size={14} /> 1920 × 1080 · 30 fps</span>
            <span className="video-chip"><Volume2 size={14} /> Thuyết minh tiếng Việt</span>
            <span className="video-chip"><Music2 size={14} /> Nhạc nền + hiệu ứng Foley</span>
          </div>
        </div>

        <div className="video-grid">
          <Card className="card--pad">
            <figure className="video-still">
              <img src={POSTER_SRC} alt="Khung hình quầy cam với biển giá 20.000 đ/kg trong video" loading="lazy" />
              <figcaption>Khung hình mở đầu: quầy cam 20.000 đ/kg giữa chợ.</figcaption>
            </figure>
          </Card>

          <Card className="card--pad">
            <div className="lesson-block">
              <span className="eyebrow">Đọc đồ thị trong video</span>
              <h3><LineChart aria-hidden="true" /> Cân bằng thị trường cam</h3>
              <p>
                Video dùng thị trường cam để minh họa quy luật cầu: khi giá giảm từ 20.000 xuống 10.000
                đ/kg, lượng cầu tăng dọc theo đường cầu. Đồ thị ở cảnh 3 dựng đúng hai hàm tuyến tính:
              </p>
              <div className="formula-box">
                Cầu: <b>Qd = 100 − 3,2P</b>
                <br />
                Cung: <b>Qs = 10 + 2,8P</b>
                <br />
                Cân bằng: <b>Qd = Qs</b> → <b>P* = 15 (nghìn đ/kg)</b>, <b>Q* = 52 kg</b>
              </div>
              <p>
                Trục tung là Giá (P) – nghìn đ/kg, trục hoành là Lượng (Q) – kg. Đường cầu xanh dốc
                xuống, đường cung cam dốc lên; giao điểm chính là điểm cân bằng mà tại đó người mua sẵn
                lòng mua đúng bằng lượng người bán sẵn lòng bán.
              </p>
              <p className="lesson-quote">
                “Giá cân bằng xuất hiện khi lượng cung bằng lượng cầu.”
              </p>
            </div>
          </Card>
        </div>

        <div className="video-scenes">
          <div className="section-intro" style={{ marginBottom: '1.25rem' }}>
            <span className="eyebrow">Diễn biến 4 cảnh</span>
            <h2>Một mạch chuyện từ chợ cam đến đồ thị</h2>
          </div>
          <ol className="scene-list">
            {SCENES.map((scene) => (
              <li className="scene-item" key={scene.time}>
                <span className="scene-item__time">{scene.time}</span>
                <div>
                  <h3>{scene.title}</h3>
                  <p>{scene.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <Card className="card--pad video-cta">
          <div>
            <h3><Sparkles aria-hidden="true" /> Muốn tự tay kéo đường cung – cầu?</h3>
            <p>
              Mở bài học tương tác để điều chỉnh hàm cầu, hàm cung và xem P*, Q* thay đổi ngay lập tức —
              hoặc tạo tài khoản để lưu tiến độ và làm bài tập có lời giải.
            </p>
          </div>
          <div className="cluster">
            <Button variant="primary" to="/preview" icon={ArrowRight}>Mở bài học tương tác</Button>
            <Button variant="secondary" to={ctaTo}>Bắt đầu học</Button>
          </div>
        </Card>
      </div>
    </>
  );
}
