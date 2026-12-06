import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LineChart,
  SlidersHorizontal,
  ClipboardList,
  Award,
  BookOpen,
  PenLine,
  Users,
  School,
  Settings,
  User,
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  CalendarDays,
  ShieldCheck,
  Info,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Logo } from './Logo.jsx';
import { Avatar } from '../ui/Avatar.jsx';
import { RoleBadge } from '../ui/Badge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../services/api.js';
import { roleLabel, timeAgo } from '../../utils/format.js';
import { homePathForRole } from '../../utils/paths.js';
import { EmptyState } from '../ui/Feedback.jsx';

const NAV = {
  student: [
    {
      label: 'Học tập',
      items: [
        { to: '/student', label: 'Tổng quan', icon: LayoutDashboard, end: true },
        { to: '/student/graph', label: 'Đồ thị cung – cầu', icon: LineChart },
        { to: '/student/simulation', label: 'Mô phỏng thị trường', icon: SlidersHorizontal },
        { to: '/student/exercises', label: 'Bài tập & đề', icon: ClipboardList },
        { to: '/student/results', label: 'Kết quả & phản hồi', icon: Award },
      ],
    },
    {
      label: 'Tài khoản',
      items: [
        { to: '/profile', label: 'Hồ sơ cá nhân', icon: User },
        { to: '/settings', label: 'Cài đặt & thông báo', icon: Settings },
      ],
    },
  ],
  teacher: [
    {
      label: 'Giảng dạy',
      items: [
        { to: '/teacher', label: 'Tổng quan lớp học', icon: LayoutDashboard, end: true },
        { to: '/teacher/topics', label: 'Chủ đề & khái niệm', icon: BookOpen },
        { to: '/teacher/builder', label: 'Dựng đồ thị & mô phỏng', icon: SlidersHorizontal },
        { to: '/teacher/exercises', label: 'Bài tập & đề', icon: ClipboardList },
        { to: '/teacher/grading', label: 'Chấm bài & phản hồi', icon: PenLine, badgeKey: 'grading' },
      ],
    },
    {
      label: 'Tài khoản',
      items: [
        { to: '/profile', label: 'Hồ sơ cá nhân', icon: User },
        { to: '/settings', label: 'Cài đặt & thông báo', icon: Settings },
      ],
    },
  ],
  admin: [
    {
      label: 'Quản trị',
      items: [
        { to: '/admin', label: 'Tổng quan hệ thống', icon: LayoutDashboard, end: true },
        { to: '/admin/users', label: 'Quản lý tài khoản', icon: Users },
        { to: '/admin/classes', label: 'Quản lý lớp học', icon: School },
        { to: '/admin/settings', label: 'Cấu hình & chủ đề', icon: Settings },
      ],
    },
    {
      label: 'Tài khoản',
      items: [{ to: '/profile', label: 'Hồ sơ cá nhân', icon: User }],
    },
  ],
};

const DETAIL_TITLES = [
  { prefix: '/student/exercises/', title: 'Làm bài tập' },
  { prefix: '/student/exams/', title: 'Đề kiểm tra' },
  { prefix: '/student/results/', title: 'Chi tiết kết quả' },
  { prefix: '/teacher/grading/', title: 'Chấm bài nộp' },
];

function Dropdown({ trigger, children, panelStyle }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="dropdown" ref={ref}>
      {trigger(open, () => setOpen((v) => !v))}
      {open ? (
        <div className="dropdown__panel" style={panelStyle}>
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

const NOTIF_ICON = {
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
};

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);
  const { data: config } = useAsync(() => api.config.get(), []);
  const notifications = useAsync(
    () => (user ? api.notifications.forUser(user.id) : Promise.resolve([])),
    [user?.id, location.pathname]
  );
  const [seenNotifications, setSeenNotifications] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  const groups = NAV[user.role] || [];
  const notes = notifications.data || [];
  const pendingCount = notes.length;

  let title = 'EconPlay';
  const detail = DETAIL_TITLES.find((d) => location.pathname.startsWith(d.prefix));
  if (detail) {
    title = detail.title;
  } else {
    let best = '';
    groups.forEach((group) =>
      group.items.forEach((item) => {
        const active = item.end
          ? location.pathname === item.to
          : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
        if (active && item.to.length > best.length) {
          best = item.to;
          title = item.label;
        }
      })
    );
  }

  const home = homePathForRole(user.role);

  return (
    <div className={`app ${navOpen ? 'app--nav-open' : ''}`.trim()}>
      <aside className="sidebar" aria-label="Điều hướng theo vai trò">
        <Logo to={home} />
        <div className="sidebar__role">
          <ShieldCheck aria-hidden="true" />
          Vai trò hiện tại
          <strong>{roleLabel[user.role]}</strong>
        </div>
        <div className="sidebar__scroll">
          {groups.map((group) => (
            <nav className="side-nav" key={group.label} aria-label={group.label}>
              <div className="side-nav__label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.badgeKey === 'grading' ? pendingCount : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `side-nav__item ${isActive ? 'active' : ''}`.trim()}
                    onClick={() => setNavOpen(false)}
                  >
                    <Icon aria-hidden="true" />
                    <span>{item.label}</span>
                    {badge ? <span className="side-nav__badge">{badge}</span> : null}
                  </NavLink>
                );
              })}
            </nav>
          ))}
        </div>
        <div className="sidebar__foot">
          <div className="sidebar-user">
            <Avatar name={user.name} color={user.color} />
            <div className="sidebar-user__meta">
              <div className="sidebar-user__name">{user.name}</div>
              <div className="sidebar-user__sub">
                {user.code} · {roleLabel[user.role]}
              </div>
            </div>
            <button
              type="button"
              className="sidebar__logout"
              aria-label="Đăng xuất"
              title="Đăng xuất"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <button type="button" className="nav-scrim" aria-label="Đóng menu điều hướng" onClick={() => setNavOpen(false)} />

      <div className="app__main">
        <header className="topbar">
          <button
            type="button"
            className="topbar__menu"
            aria-label="Mở menu điều hướng"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(true)}
          >
            <Menu size={19} />
          </button>
          <div className="topbar__crumb">
            <span>EconPlay</span>
            <ChevronRight aria-hidden="true" />
            <strong>{title}</strong>
          </div>
          <div className="topbar__spacer" />
          <div className="topbar__actions">
            <span className="topbar__semester">
              <CalendarDays aria-hidden="true" />
              {config?.semester || 'Học kỳ 1 · 2026–2027'}
            </span>
            <Dropdown
              panelStyle={{ width: 340, maxWidth: 'calc(100vw - 2rem)' }}
              trigger={(open, toggle) => (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Thông báo"
                  aria-expanded={open}
                  onClick={() => {
                    toggle();
                    setSeenNotifications(true);
                  }}
                >
                  <Bell aria-hidden="true" />
                  {notes.length && !seenNotifications ? <span className="icon-btn__dot" /> : null}
                </button>
              )}
            >
              {(close) => (
                <div>
                  <div className="dropdown__header">Thông báo</div>
                  {notes.length === 0 ? (
                    <EmptyState
                      icon={Bell}
                      title="Không có thông báo mới"
                      text="Các cập nhật về bài nộp và phản hồi sẽ xuất hiện tại đây."
                    />
                  ) : (
                    notes.map((note) => {
                      const Icon = NOTIF_ICON[note.tone] || Info;
                      return (
                        <button
                          key={note.id}
                          type="button"
                          className="dropdown__item"
                          style={{ alignItems: 'flex-start' }}
                          onClick={() => {
                            close();
                            if (note.to) navigate(note.to);
                          }}
                        >
                          <Icon size={16} style={{ marginTop: 2 }} aria-hidden="true" />
                          <span style={{ minWidth: 0 }}>
                            <span className="strong" style={{ display: 'block', fontSize: '0.82rem' }}>
                              {note.title}
                            </span>
                            <span className="small muted" style={{ display: 'block' }}>
                              {note.text}
                            </span>
                            <span className="tiny muted">{timeAgo(note.at)}</span>
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </Dropdown>

            <Dropdown
              trigger={(open, toggle) => (
                <button
                  type="button"
                  className="topbar__user"
                  aria-label="Menu tài khoản"
                  aria-expanded={open}
                  onClick={toggle}
                >
                  <Avatar name={user.name} color={user.color} size="sm" />
                  <span className="topbar__user-name">{user.name}</span>
                  <ChevronDown aria-hidden="true" />
                </button>
              )}
            >
              {(close) => (
                <div>
                  <div style={{ padding: '0.6rem 0.7rem 0.5rem' }}>
                    <div className="strong">{user.name}</div>
                    <div className="small muted">{user.email}</div>
                    <div style={{ marginTop: '0.4rem' }}>
                      <RoleBadge role={user.role} />
                    </div>
                  </div>
                  <div className="dropdown__divider" />
                  <button
                    type="button"
                    className="dropdown__item"
                    onClick={() => {
                      close();
                      navigate('/profile');
                    }}
                  >
                    <User aria-hidden="true" /> Hồ sơ cá nhân
                  </button>
                  <button
                    type="button"
                    className="dropdown__item"
                    onClick={() => {
                      close();
                      navigate('/settings');
                    }}
                  >
                    <Settings aria-hidden="true" /> Cài đặt & thông báo
                  </button>
                  <div className="dropdown__divider" />
                  <button
                    type="button"
                    className="dropdown__item"
                    onClick={() => {
                      close();
                      logout();
                      navigate('/login');
                    }}
                  >
                    <LogOut aria-hidden="true" /> Đăng xuất
                  </button>
                </div>
              )}
            </Dropdown>
          </div>
        </header>

        <div className="page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
