export const num = (n, decimals = 2) => {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  const value = Number(n);
  const rounded = Math.abs(value) >= 1000 ? Math.round(value) : Math.round(value * 10 ** decimals) / 10 ** decimals;
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: decimals,
  }).format(rounded);
};

export const numInt = (n) => {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(Number(n)));
};

export const pct = (n, decimals = 0) => {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: decimals }).format(n)}%`;
};

export const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const fmtDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const fmtShortDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
};

export const daysLeft = (iso) => {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86400000);
};

export const dueLabel = (iso) => {
  const d = daysLeft(iso);
  if (d === null) return '—';
  if (d < 0) return `Đã quá hạn ${Math.abs(d)} ngày`;
  if (d === 0) return 'Hạn hôm nay';
  if (d === 1) return 'Còn 1 ngày';
  return `Còn ${d} ngày`;
};

export const timeAgo = (iso) => {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return fmtDate(iso);
};

export const initials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const avatarClass = (color) => `avatar avatar--${color || 'c1'}`;

export const roleLabel = {
  guest: 'Khách',
  student: 'Sinh viên',
  teacher: 'Giảng viên',
  admin: 'Quản trị viên',
};

export const roleBadgeClass = {
  student: 'badge badge--info',
  teacher: 'badge badge--success',
  admin: 'badge badge--gold',
};

export const statusLabel = {
  active: 'Đang hoạt động',
  disabled: 'Tạm khóa',
  published: 'Đã phát hành',
  draft: 'Bản nháp',
  archived: 'Đã lưu trữ',
  pending: 'Chờ chấm',
  graded: 'Đã chấm',
  submitted: 'Đã nộp',
  not_started: 'Chưa làm',
};

export const statusBadge = {
  active: 'badge badge--success',
  disabled: 'badge badge--danger',
  published: 'badge badge--success',
  draft: 'badge badge--warning',
  archived: 'badge badge--neutral',
  pending: 'badge badge--warning',
  graded: 'badge badge--success',
};

export const exerciseTypeLabel = {
  practice: 'Bài luyện tập',
  exam: 'Đề kiểm tra',
};

export const difficultyLabel = {
  basic: 'Cơ bản',
  intermediate: 'Trung bình',
  advanced: 'Nâng cao',
};

export const difficultyBadge = {
  basic: 'badge badge--success',
  intermediate: 'badge badge--info',
  advanced: 'badge badge--danger',
};

export const subjectLabel = {
  micro: 'Kinh tế vi mô',
  macro: 'Kinh tế vĩ mô',
};
