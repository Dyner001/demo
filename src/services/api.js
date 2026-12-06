import { getDB, saveDB, resetDB, getSessionUserId, setSessionUserId, clearSession } from './storage.js';
import { autoGrade } from '../utils/economics.js';

export class ApiError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'ApiError';
    this.field = field;
  }
}

const wait = (min = 200, max = 420) =>
  new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));

const now = () => new Date().toISOString();
const clone = (value) => JSON.parse(JSON.stringify(value));
const uid = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const stripPassword = (user) => {
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
};
const AVATAR_COLORS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];

function pushActivity(db, actorId, type, text) {
  db.activity = db.activity || [];
  db.activity.unshift({
    id: uid('act'),
    at: now(),
    actorId,
    type,
    text,
  });
  db.activity = db.activity.slice(0, 120);
}

function findUser(db, id) {
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new ApiError('Không tìm thấy người dùng.');
  return user;
}

function findExercise(db, id) {
  const exercise = db.exercises.find((e) => e.id === id);
  if (!exercise) throw new ApiError('Không tìm thấy bài tập.');
  return exercise;
}

function bumpProgress(db, studentId, topicId, scorePercent, note) {
  if (!topicId) return;
  db.progressLogs = db.progressLogs || [];
  let log = db.progressLogs.find((p) => p.studentId === studentId && p.topicId === topicId);
  if (!log) {
    log = {
      id: `pl-${studentId}-${topicId}`,
      studentId,
      topicId,
      mastery: 0,
      minutes: 0,
      lastActivityAt: now(),
      activities: [],
    };
    db.progressLogs.push(log);
  }
  const target = Math.min(100, Math.round(scorePercent * 0.9));
  log.mastery = Math.min(100, Math.max(log.mastery, target));
  log.minutes += 20;
  log.lastActivityAt = now();
  log.activities = log.activities || [];
  log.activities.unshift({ type: 'submit', at: now(), note });
  log.activities = log.activities.slice(0, 8);
}

export const authApi = {
  async login(email, password) {
    await wait();
    const db = getDB();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    );
    if (!user || user.password !== password) {
      throw new ApiError('Email hoặc mật khẩu không đúng. Vui lòng kiểm tra lại.', 'email');
    }
    if (user.status === 'disabled') {
      throw new ApiError('Tài khoản đang bị tạm khóa. Liên hệ quản trị viên để mở lại.', 'email');
    }
    user.lastLoginAt = now();
    pushActivity(db, user.id, 'login', 'đăng nhập hệ thống');
    saveDB(db);
    setSessionUserId(user.id);
    return clone(stripPassword(user));
  },

  async register({ name, email, password, classId }) {
    await wait();
    const db = getDB();
    if (!db.config.allowSelfRegister) {
      throw new ApiError('Hệ thống đang tạm đóng đăng ký tự do. Vui lòng liên hệ giảng viên.');
    }
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (cleanName.length < 3) throw new ApiError('Họ tên cần ít nhất 3 ký tự.', 'name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new ApiError('Email chưa đúng định dạng.', 'email');
    }
    if (String(password || '').length < 6) {
      throw new ApiError('Mật khẩu cần ít nhất 6 ký tự.', 'password');
    }
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new ApiError('Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.', 'email');
    }
    const studentCount = db.users.filter((u) => u.role === 'student').length + 1;
    const user = {
      id: uid('u'),
      name: cleanName,
      email: cleanEmail,
      password,
      role: 'student',
      classId: classId || db.config.defaultClassId || null,
      code: `SV${String(studentCount).padStart(3, '0')}`,
      phone: '',
      status: 'active',
      color: AVATAR_COLORS[studentCount % AVATAR_COLORS.length],
      settings: { gradeNotif: true, weeklyDigest: false, emailNotif: false },
      createdAt: now(),
      lastLoginAt: now(),
    };
    db.users.push(user);
    pushActivity(db, user.id, 'register', 'tạo tài khoản sinh viên mới');
    saveDB(db);
    setSessionUserId(user.id);
    return clone(stripPassword(user));
  },

  async me() {
    await wait(60, 140);
    const id = getSessionUserId();
    if (!id) return null;
    const db = getDB();
    const user = db.users.find((u) => u.id === id);
    if (!user || user.status === 'disabled') return null;
    return clone(stripPassword(user));
  },

  async refreshSession() {
    const id = getSessionUserId();
    if (!id) return null;
    const db = getDB();
    const user = db.users.find((u) => u.id === id && u.status !== 'disabled');
    return user ? clone(stripPassword(user)) : null;
  },

  logout() {
    clearSession();
  },

  async updateProfile(userId, patch) {
    await wait();
    const db = getDB();
    const user = findUser(db, userId);
    const allowed = ['name', 'phone', 'color', 'settings'];
    allowed.forEach((key) => {
      if (patch[key] !== undefined) user[key] = patch[key];
    });
    if (patch.name !== undefined && String(patch.name).trim().length < 3) {
      throw new ApiError('Họ tên cần ít nhất 3 ký tự.', 'name');
    }
    saveDB(db);
    return clone(stripPassword(user));
  },

  async requestDemoReset(email) {
    await wait(320, 620);
    const db = getDB();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase()
    );
    if (!user) {
      throw new ApiError('Không tìm thấy tài khoản với email này trong hệ thống demo.', 'email');
    }
    if (user.status === 'disabled') {
      throw new ApiError('Tài khoản đang bị tạm khóa. Liên hệ quản trị viên.', 'email');
    }
    return { email: user.email, name: user.name, code: 'ECON-2468' };
  },

  async confirmDemoReset(email, code) {
    await wait(320, 620);
    if (String(code || '').trim().toUpperCase() !== 'ECON-2468') {
      throw new ApiError('Mã xác nhận không đúng. Với bản demo, mã là ECON-2468.', 'code');
    }
    const db = getDB();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase()
    );
    if (!user) throw new ApiError('Không tìm thấy tài khoản.', 'email');
    user.password = '123456';
    pushActivity(db, user.id, 'password', 'đặt lại mật khẩu qua luồng demo');
    saveDB(db);
    return { email: user.email, name: user.name };
  },
};

export const api = {
  users: {
    async list() {
      await wait(140, 280);
      return clone(getDB().users.map(stripPassword));
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      const email = String(payload.email || '').trim().toLowerCase();
      if (!payload.name || String(payload.name).trim().length < 3) {
        throw new ApiError('Họ tên cần ít nhất 3 ký tự.', 'name');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ApiError('Email chưa đúng định dạng.', 'email');
      }
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw new ApiError('Email đã tồn tại trong hệ thống.', 'email');
      }
      const role = payload.role || 'student';
      const roleCount = db.users.filter((u) => u.role === role).length + 1;
      const prefix = role === 'student' ? 'SV' : role === 'teacher' ? 'GV' : 'AD';
      const user = {
        id: uid('u'),
        name: String(payload.name).trim(),
        email,
        password: payload.password || '123456',
        role,
        classId: role === 'admin' ? null : payload.classId || db.config.defaultClassId || null,
        code: payload.code || `${prefix}${String(roleCount).padStart(3, '0')}`,
        phone: payload.phone || '',
        status: payload.status || 'active',
        color: payload.color || AVATAR_COLORS[roleCount % AVATAR_COLORS.length],
        settings: { gradeNotif: true, weeklyDigest: false, emailNotif: false },
        createdAt: now(),
        lastLoginAt: null,
      };
      db.users.push(user);
      pushActivity(db, actorId, 'user', `tạo tài khoản ${user.name}`);
      saveDB(db);
      return clone(stripPassword(user));
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const user = findUser(db, id);
      if (patch.email) {
        const email = patch.email.trim().toLowerCase();
        if (db.users.some((u) => u.id !== id && u.email.toLowerCase() === email)) {
          throw new ApiError('Email đã được dùng cho tài khoản khác.', 'email');
        }
        user.email = email;
      }
      ['name', 'phone', 'role', 'classId', 'code', 'status', 'color'].forEach((key) => {
        if (patch[key] !== undefined) user[key] = patch[key];
      });
      if (patch.password) user.password = patch.password;
      if (user.role === 'admin') user.classId = null;
      pushActivity(db, actorId, 'user', `cập nhật tài khoản ${user.name}`);
      saveDB(db);
      return clone(stripPassword(user));
    },
    async remove(id, actorId) {
      await wait();
      const db = getDB();
      if (id === actorId) throw new ApiError('Bạn không thể xóa tài khoản đang đăng nhập.');
      const user = db.users.find((u) => u.id === id);
      if (!user) throw new ApiError('Không tìm thấy tài khoản.');
      db.users = db.users.filter((u) => u.id !== id);
      db.submissions = db.submissions.filter((s) => s.studentId !== id);
      db.progressLogs = db.progressLogs.filter((p) => p.studentId !== id);
      pushActivity(db, actorId, 'user', `xóa tài khoản ${user.name}`);
      saveDB(db);
    },
  },

  classes: {
    async list() {
      await wait(140, 260);
      return clone(getDB().classes);
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      if (!payload.name || !payload.code) throw new ApiError('Cần nhập mã lớp và tên lớp.');
      if (db.classes.some((c) => c.code.toLowerCase() === payload.code.trim().toLowerCase())) {
        throw new ApiError('Mã lớp đã tồn tại.', 'code');
      }
      const item = {
        id: uid('c'),
        code: payload.code.trim(),
        name: payload.name.trim(),
        semester: payload.semester || db.config.semester,
        teacherId: payload.teacherId || null,
        schedule: payload.schedule || '',
        room: payload.room || '',
        status: payload.status || 'active',
        createdAt: now(),
      };
      db.classes.push(item);
      pushActivity(db, actorId, 'class', `tạo lớp ${item.code}`);
      saveDB(db);
      return clone(item);
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const item = db.classes.find((c) => c.id === id);
      if (!item) throw new ApiError('Không tìm thấy lớp học.');
      if (patch.code && db.classes.some((c) => c.id !== id && c.code.toLowerCase() === patch.code.trim().toLowerCase())) {
        throw new ApiError('Mã lớp đã tồn tại.', 'code');
      }
      ['code', 'name', 'semester', 'teacherId', 'schedule', 'room', 'status'].forEach((key) => {
        if (patch[key] !== undefined) item[key] = patch[key];
      });
      pushActivity(db, actorId, 'class', `cập nhật lớp ${item.code}`);
      saveDB(db);
      return clone(item);
    },
    async remove(id, actorId) {
      await wait();
      const db = getDB();
      const item = db.classes.find((c) => c.id === id);
      if (!item) throw new ApiError('Không tìm thấy lớp học.');
      const students = db.users.filter((u) => u.classId === id);
      if (students.length) {
        throw new ApiError(`Lớp còn ${students.length} tài khoản. Hãy chuyển sinh viên sang lớp khác trước.`);
      }
      db.classes = db.classes.filter((c) => c.id !== id);
      pushActivity(db, actorId, 'class', `xóa lớp ${item.code}`);
      saveDB(db);
    },
  },

  topics: {
    async list() {
      await wait(140, 260);
      return clone(getDB().topics);
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      if (!payload.title) throw new ApiError('Cần nhập tên chủ đề.', 'title');
      const item = {
        id: uid('t'),
        code: payload.code || `C${db.topics.length + 1}`,
        title: payload.title.trim(),
        subject: payload.subject || 'micro',
        description: payload.description || '',
        order: Number(payload.order) || db.topics.length + 1,
        status: payload.status || 'draft',
        createdBy: actorId,
        createdAt: now(),
        updatedAt: now(),
      };
      db.topics.push(item);
      pushActivity(db, actorId, 'topic', `tạo chủ đề “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const item = db.topics.find((t) => t.id === id);
      if (!item) throw new ApiError('Không tìm thấy chủ đề.');
      ['code', 'title', 'subject', 'description', 'order', 'status'].forEach((key) => {
        if (patch[key] !== undefined) item[key] = patch[key];
      });
      item.updatedAt = now();
      pushActivity(db, actorId, 'topic', `cập nhật chủ đề “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async remove(id, actorId) {
      await wait();
      const db = getDB();
      const item = db.topics.find((t) => t.id === id);
      if (!item) throw new ApiError('Không tìm thấy chủ đề.');
      const usedByExercise = db.exercises.some((e) => e.topicId === id);
      const usedByGraph = db.graphs.some((g) => g.topicId === id) || db.simulations.some((s) => s.topicId === id);
      if (usedByExercise || usedByGraph) {
        throw new ApiError('Chủ đề đang được dùng bởi bài tập/đồ thị. Hãy lưu trữ thay vì xóa.');
      }
      db.topics = db.topics.filter((t) => t.id !== id);
      db.concepts = db.concepts.filter((c) => c.topicId !== id);
      pushActivity(db, actorId, 'topic', `xóa chủ đề “${item.title}”`);
      saveDB(db);
    },
  },

  concepts: {
    async list() {
      await wait(120, 240);
      return clone(getDB().concepts);
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      if (!payload.title) throw new ApiError('Cần nhập tên khái niệm.', 'title');
      if (!payload.topicId) throw new ApiError('Cần chọn chủ đề.', 'topicId');
      const item = {
        id: uid('con'),
        topicId: payload.topicId,
        title: payload.title.trim(),
        summary: payload.summary || '',
        formula: payload.formula || '',
        example: payload.example || '',
        difficulty: payload.difficulty || 'basic',
        status: payload.status || 'published',
        createdAt: now(),
        updatedAt: now(),
      };
      db.concepts.push(item);
      pushActivity(db, actorId, 'concept', `thêm khái niệm “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const item = db.concepts.find((c) => c.id === id);
      if (!item) throw new ApiError('Không tìm thấy khái niệm.');
      ['topicId', 'title', 'summary', 'formula', 'example', 'difficulty', 'status'].forEach((key) => {
        if (patch[key] !== undefined) item[key] = patch[key];
      });
      item.updatedAt = now();
      saveDB(db);
      return clone(item);
    },
    async remove(id) {
      await wait();
      const db = getDB();
      db.concepts = db.concepts.filter((c) => c.id !== id);
      saveDB(db);
    },
  },

  graphs: {
    async list() {
      await wait(140, 260);
      return clone(getDB().graphs);
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      if (!payload.title) throw new ApiError('Cần đặt tên đồ thị.', 'title');
      const item = {
        id: uid('g'),
        title: payload.title,
        topicId: payload.topicId || null,
        description: payload.description || '',
        params: payload.params,
        policy: payload.policy || null,
        createdBy: actorId,
        status: payload.status || 'draft',
        createdAt: now(),
        updatedAt: now(),
      };
      db.graphs.push(item);
      pushActivity(db, actorId, 'graph', `tạo đồ thị “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const item = db.graphs.find((g) => g.id === id);
      if (!item) throw new ApiError('Không tìm thấy đồ thị.');
      ['title', 'topicId', 'description', 'params', 'policy', 'status'].forEach((key) => {
        if (patch[key] !== undefined) item[key] = patch[key];
      });
      item.updatedAt = now();
      pushActivity(db, actorId, 'graph', `cập nhật đồ thị “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async remove(id) {
      await wait();
      const db = getDB();
      db.graphs = db.graphs.filter((g) => g.id !== id);
      saveDB(db);
    },
  },

  simulations: {
    async list() {
      await wait(140, 260);
      return clone(getDB().simulations);
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      if (!payload.title) throw new ApiError('Cần đặt tên mô phỏng.', 'title');
      const item = {
        id: uid('sim'),
        title: payload.title,
        topicId: payload.topicId || null,
        description: payload.description || '',
        params: payload.params,
        policy: payload.policy,
        assumptions: payload.assumptions || [],
        createdBy: actorId,
        status: payload.status || 'draft',
        createdAt: now(),
        updatedAt: now(),
      };
      db.simulations.push(item);
      pushActivity(db, actorId, 'simulation', `tạo mô phỏng “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const item = db.simulations.find((s) => s.id === id);
      if (!item) throw new ApiError('Không tìm thấy mô phỏng.');
      ['title', 'topicId', 'description', 'params', 'policy', 'assumptions', 'status'].forEach((key) => {
        if (patch[key] !== undefined) item[key] = patch[key];
      });
      item.updatedAt = now();
      pushActivity(db, actorId, 'simulation', `cập nhật mô phỏng “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async remove(id) {
      await wait();
      const db = getDB();
      db.simulations = db.simulations.filter((s) => s.id !== id);
      saveDB(db);
    },
  },

  exercises: {
    async list() {
      await wait(140, 260);
      return clone(getDB().exercises);
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      if (!payload.title) throw new ApiError('Cần nhập tên bài tập.', 'title');
      if (!payload.questions || !payload.questions.length) {
        throw new ApiError('Bài tập cần ít nhất một câu hỏi.', 'questions');
      }
      const questions = payload.questions.map((q, index) => ({
        ...q,
        id: q.id || `${uid('q')}${index}`,
        points: Number(q.points) || 0,
      }));
      const item = {
        id: uid('ex'),
        title: payload.title.trim(),
        topicId: payload.topicId || null,
        type: payload.type || 'practice',
        difficulty: payload.difficulty || 'basic',
        description: payload.description || '',
        questions,
        maxScore: questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0),
        dueDate: payload.dueDate || null,
        classId: payload.classId || null,
        status: payload.status || 'draft',
        createdBy: actorId,
        createdAt: now(),
        updatedAt: now(),
      };
      db.exercises.push(item);
      pushActivity(db, actorId, 'exercise', `tạo bài tập “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const item = db.exercises.find((e) => e.id === id);
      if (!item) throw new ApiError('Không tìm thấy bài tập.');
      const fields = ['title', 'topicId', 'type', 'difficulty', 'description', 'dueDate', 'classId', 'status'];
      fields.forEach((key) => {
        if (patch[key] !== undefined) item[key] = patch[key];
      });
      if (patch.questions) {
        item.questions = patch.questions.map((q, index) => ({
          ...q,
          id: q.id || `${uid('q')}${index}`,
          points: Number(q.points) || 0,
        }));
        item.maxScore = item.questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
      }
      item.updatedAt = now();
      pushActivity(db, actorId, 'exercise', `cập nhật bài tập “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async remove(id) {
      await wait();
      const db = getDB();
      if (db.submissions.some((s) => s.exerciseId === id)) {
        throw new ApiError('Bài tập đã có bài nộp, không thể xóa. Hãy chuyển sang trạng thái lưu trữ.');
      }
      if (db.examSets.some((es) => es.exerciseIds.includes(id))) {
        throw new ApiError('Bài tập đang nằm trong một đề kiểm tra. Hãy gỡ khỏi đề trước.');
      }
      db.exercises = db.exercises.filter((e) => e.id !== id);
      saveDB(db);
    },
  },

  examSets: {
    async list() {
      await wait(120, 240);
      return clone(getDB().examSets);
    },
    async create(payload, actorId) {
      await wait();
      const db = getDB();
      if (!payload.title) throw new ApiError('Cần nhập tên đề.', 'title');
      const item = {
        id: uid('es'),
        title: payload.title,
        description: payload.description || '',
        exerciseIds: payload.exerciseIds || [],
        duration: Number(payload.duration) || 45,
        dueDate: payload.dueDate || null,
        classId: payload.classId || null,
        status: payload.status || 'draft',
        createdBy: actorId,
        createdAt: now(),
        updatedAt: now(),
      };
      db.examSets.push(item);
      pushActivity(db, actorId, 'exam', `tạo đề “${item.title}”`);
      saveDB(db);
      return clone(item);
    },
    async update(id, patch, actorId) {
      await wait();
      const db = getDB();
      const item = db.examSets.find((e) => e.id === id);
      if (!item) throw new ApiError('Không tìm thấy đề kiểm tra.');
      ['title', 'description', 'exerciseIds', 'duration', 'dueDate', 'classId', 'status'].forEach((key) => {
        if (patch[key] !== undefined) item[key] = patch[key];
      });
      item.updatedAt = now();
      saveDB(db);
      return clone(item);
    },
    async remove(id) {
      await wait();
      const db = getDB();
      db.examSets = db.examSets.filter((e) => e.id !== id);
      saveDB(db);
    },
  },

  submissions: {
    async list() {
      await wait(140, 280);
      return clone(getDB().submissions);
    },
    async submit({ exerciseId, studentId, answers }) {
      await wait();
      const db = getDB();
      const exercise = findExercise(db, exerciseId);
      const user = findUser(db, studentId);
      if (exercise.status !== 'published') {
        throw new ApiError('Bài tập này chưa được mở cho sinh viên.');
      }
      const attempts = db.submissions.filter((s) => s.exerciseId === exerciseId && s.studentId === studentId).length;
      if (attempts >= db.config.maxAttempts) {
        throw new ApiError(`Bạn đã dùng hết ${db.config.maxAttempts} lượt làm bài. Liên hệ giảng viên nếu cần mở thêm.`);
      }
      const answered = exercise.questions.filter((q) => {
        const value = answers[q.id];
        return value !== undefined && value !== null && String(value).trim() !== '';
      });
      if (answered.length < exercise.questions.length) {
        throw new ApiError('Bạn cần trả lời đầy đủ các câu hỏi trước khi nộp bài.', 'answers');
      }
      const graded = autoGrade(exercise, answers);
      const submission = {
        id: uid('sub'),
        exerciseId,
        studentId,
        classId: user.classId,
        answers,
        autoScore: graded.score,
        score: null,
        status: 'pending',
        submittedAt: now(),
        gradedAt: null,
        gradedBy: null,
        feedback: '',
        criteria: [],
      };
      db.submissions.unshift(submission);
      bumpProgress(
        db,
        studentId,
        exercise.topicId,
        (graded.score / (graded.maxScore || 1)) * 100,
        `nộp bài “${exercise.title}” – tự chấm ${graded.score}/${graded.maxScore}`
      );
      pushActivity(db, studentId, 'submit', `nộp bài “${exercise.title}”`);
      saveDB(db);
      return { ...clone(submission), autoResult: clone(graded) };
    },
    async grade(submissionId, { score, feedback, criteria }, graderId) {
      await wait();
      const db = getDB();
      const submission = db.submissions.find((s) => s.id === submissionId);
      if (!submission) throw new ApiError('Không tìm thấy bài nộp.');
      const exercise = findExercise(db, submission.exerciseId);
      const numeric = Number(score);
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > exercise.maxScore) {
        throw new ApiError(`Điểm phải nằm trong khoảng 0 đến ${exercise.maxScore}.`, 'score');
      }
      submission.score = Math.round(numeric * 10) / 10;
      submission.feedback = feedback || '';
      submission.criteria = criteria || [];
      submission.status = 'graded';
      submission.gradedAt = now();
      submission.gradedBy = graderId;
      const student = db.users.find((u) => u.id === submission.studentId);
      pushActivity(
        db,
        graderId,
        'grade',
        `chấm bài của ${student ? student.name : 'sinh viên'} – ${submission.score}/${exercise.maxScore}`
      );
      saveDB(db);
      return clone(submission);
    },
    async resetAttempt(studentId, exerciseId, actorId) {
      await wait();
      const db = getDB();
      db.submissions = db.submissions.filter(
        (s) => !(s.studentId === studentId && s.exerciseId === exerciseId)
      );
      pushActivity(db, actorId, 'submission', 'mở lại lượt làm bài cho sinh viên');
      saveDB(db);
    },
  },

  progressLogs: {
    async list() {
      await wait(120, 240);
      return clone(getDB().progressLogs);
    },
  },

  activity: {
    async list() {
      await wait(120, 220);
      return clone(getDB().activity);
    },
  },

  config: {
    async get() {
      await wait(100, 200);
      return clone(getDB().config);
    },
    async update(patch, actorId) {
      await wait();
      const db = getDB();
      const allowed = [
        'appName',
        'semester',
        'passingScore',
        'maxAttempts',
        'allowSelfRegister',
        'showSolutionsAfterSubmit',
        'defaultClassId',
      ];
      allowed.forEach((key) => {
        if (patch[key] !== undefined) db.config[key] = patch[key];
      });
      db.config.updatedAt = now();
      db.config.updatedBy = actorId;
      pushActivity(db, actorId, 'config', 'cập nhật cấu hình hệ thống');
      saveDB(db);
      return clone(db.config);
    },
    async resetAll() {
      await wait(500, 700);
      resetDB();
      return true;
    },
  },

  notifications: {
    async forUser(userId) {
      await wait(80, 180);
      const db = getDB();
      const user = db.users.find((u) => u.id === userId);
      if (!user) return [];
      if (user.role === 'student') {
        const graded = db.submissions
          .filter((s) => s.studentId === userId && s.status === 'graded')
          .sort((a, b) => new Date(b.gradedAt || 0) - new Date(a.gradedAt || 0))
          .slice(0, 3)
          .map((s) => {
            const exercise = db.exercises.find((e) => e.id === s.exerciseId);
            return {
              id: `n-${s.id}`,
              title: 'Bài tập đã được chấm',
              text: `${exercise ? exercise.title : 'Bài tập'} · ${s.score}/${exercise ? exercise.maxScore : 10} điểm`,
              at: s.gradedAt,
              to: `/student/results/${s.id}`,
              tone: 'success',
            };
          });
        const pending = db.submissions.filter(
          (s) => s.studentId === userId && s.status === 'pending'
        );
        if (pending.length) {
          graded.unshift({
            id: 'n-pending',
            title: `${pending.length} bài nộp đang chờ nhận xét`,
            text: 'Giảng viên sẽ phản hồi trong thời gian sớm nhất.',
            at: pending[0].submittedAt,
            to: '/student/results',
            tone: 'info',
          });
        }
        return graded;
      }
      if (user.role === 'teacher') {
        const classIds = db.classes.filter((c) => c.teacherId === userId).map((c) => c.id);
        return db.submissions
          .filter((s) => s.status === 'pending' && classIds.includes(s.classId))
          .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
          .slice(0, 4)
          .map((s) => {
            const student = db.users.find((u) => u.id === s.studentId);
            const exercise = db.exercises.find((e) => e.id === s.exerciseId);
            return {
              id: `n-${s.id}`,
              title: 'Bài nộp cần chấm',
              text: `${student ? student.name : 'Sinh viên'} · ${exercise ? exercise.title : ''}`,
              at: s.submittedAt,
              to: `/teacher/grading/${s.id}`,
              tone: 'warning',
            };
          });
      }
      return db.activity.slice(0, 4).map((a) => {
        const actor = db.users.find((u) => u.id === a.actorId);
        return {
          id: `n-${a.id}`,
          title: 'Hoạt động hệ thống',
          text: `${actor ? actor.name : 'Người dùng'} ${a.text}`,
          at: a.at,
          to: '/admin',
          tone: 'info',
        };
      });
    },
  },

  dashboard: {
    async student(studentId) {
      await wait(220, 400);
      const db = getDB();
      const student = findUser(db, studentId);
      const classItem = db.classes.find((c) => c.id === student.classId) || null;
      const publishedTopics = db.topics
        .filter((t) => t.status === 'published')
        .sort((a, b) => a.order - b.order);
      const logs = db.progressLogs.filter((p) => p.studentId === studentId);
      const progress = publishedTopics.map((topic) => {
        const log = logs.find((l) => l.topicId === topic.id);
        return {
          topic,
          mastery: log ? log.mastery : 0,
          minutes: log ? log.minutes : 0,
          lastActivityAt: log ? log.lastActivityAt : null,
        };
      });
      const completion = progress.length
        ? Math.round(progress.reduce((sum, p) => sum + p.mastery, 0) / progress.length)
        : 0;
      const classExercises = db.exercises.filter(
        (e) => e.status === 'published' && (!e.classId || e.classId === student.classId)
      );
      const userSubs = db.submissions.filter((s) => s.studentId === studentId);
      const latestByExercise = new Map();
      userSubs.forEach((s) => {
        const cur = latestByExercise.get(s.exerciseId);
        if (!cur || new Date(s.submittedAt) > new Date(cur.submittedAt)) latestByExercise.set(s.exerciseId, s);
      });
      const decorateSubmission = (s) => {
        const exercise = db.exercises.find((e) => e.id === s.exerciseId);
        return {
          ...s,
          exerciseTitle: exercise ? exercise.title : 'Bài tập',
          maxScore: exercise ? exercise.maxScore : 10,
          percent: exercise && s.score != null ? Math.round((s.score / exercise.maxScore) * 100) : null,
        };
      };
      const submissions = userSubs
        .map(decorateSubmission)
        .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
      const graded = submissions.filter((s) => s.score != null);
      const avgScore = graded.length
        ? Math.round((graded.reduce((sum, s) => sum + s.score, 0) / graded.length) * 10) / 10
        : null;
      const avgPercent = graded.length
        ? Math.round(graded.reduce((sum, s) => sum + (s.percent || 0), 0) / graded.length)
        : null;
      const exercises = classExercises.map((exercise) => {
        const submission = latestByExercise.get(exercise.id) || null;
        return {
          ...exercise,
          submission: submission ? decorateSubmission(submission) : null,
          status: submission ? submission.status : 'not_started',
        };
      });
      const upcoming = exercises
        .filter((e) => !e.submission && (!e.dueDate || new Date(e.dueDate) > new Date()))
        .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));
      const examSets = db.examSets
        .filter((es) => es.status === 'published' && (!es.classId || es.classId === student.classId))
        .map((es) => ({
          ...es,
          exercises: es.exerciseIds
            .map((id) => exercises.find((e) => e.id === id))
            .filter(Boolean),
        }));
      const recentResults = submissions
        .filter((s) => s.status === 'graded')
        .sort((a, b) => new Date(b.gradedAt || 0) - new Date(a.gradedAt || 0))
        .slice(0, 4);
      return clone({
        student: stripPassword(student),
        classItem,
        progress,
        completion,
        gradedCount: graded.length,
        pendingCount: submissions.filter((s) => s.status === 'pending').length,
        avgScore,
        avgPercent,
        totalMinutes: logs.reduce((sum, l) => sum + (l.minutes || 0), 0),
        exercises,
        upcoming,
        examSets,
        submissions,
        recentResults,
      });
    },

    async teacher(teacherId) {
      await wait(220, 400);
      const db = getDB();
      const teacher = findUser(db, teacherId);
      const classes = db.classes.filter((c) => c.teacherId === teacherId);
      const classIds = classes.map((c) => c.id);
      const students = db.users.filter((u) => u.role === 'student' && classIds.includes(u.classId));
      const submissions = db.submissions.filter((s) => classIds.includes(s.classId));
      const pending = submissions.filter((s) => s.status === 'pending');
      const decorate = (s) => {
        const exercise = db.exercises.find((e) => e.id === s.exerciseId);
        const student = db.users.find((u) => u.id === s.studentId);
        const classItem = db.classes.find((c) => c.id === s.classId);
        return {
          ...s,
          exerciseTitle: exercise ? exercise.title : 'Bài tập',
          maxScore: exercise ? exercise.maxScore : 10,
          topicId: exercise ? exercise.topicId : null,
          studentName: student ? student.name : 'Sinh viên',
          studentCode: student ? student.code : '',
          studentColor: student ? student.color : 'c1',
          className: classItem ? classItem.code : '',
          percent: s.score != null && exercise ? Math.round((s.score / exercise.maxScore) * 100) : null,
        };
      };
      const graded = submissions.filter((s) => s.score != null).map(decorate);
      const publishedTopics = db.topics.filter((t) => t.status === 'published');
      const logs = db.progressLogs.filter((p) => students.some((s) => s.id === p.studentId));
      const classStats = classes.map((c) => {
        const classStudents = students.filter((s) => s.classId === c.id);
        const classSubs = submissions.filter((s) => s.classId === c.id);
        const masteryValues = classStudents.map((s) => {
          const studentLogs = logs.filter((l) => l.studentId === s.id);
          return publishedTopics.length
            ? studentLogs.reduce((sum, l) => sum + l.mastery, 0) / publishedTopics.length
            : 0;
        });
        return {
          ...c,
          studentCount: classStudents.length,
          pendingCount: classSubs.filter((s) => s.status === 'pending').length,
          submissionCount: classSubs.length,
          avgMastery: masteryValues.length
            ? Math.round(masteryValues.reduce((a, b) => a + b, 0) / masteryValues.length)
            : 0,
        };
      });
      const bands = [
        { label: '< 5', min: 0, max: 49.99 },
        { label: '5 – 6,4', min: 50, max: 64.99 },
        { label: '6,5 – 7,9', min: 65, max: 79.99 },
        { label: '8 – 8,9', min: 80, max: 89.99 },
        { label: '9 – 10', min: 90, max: 100 },
      ].map((band) => ({
        ...band,
        count: graded.filter((s) => s.percent != null && s.percent >= band.min && s.percent <= band.max).length,
      }));
      const avgPercent = graded.length
        ? Math.round(graded.reduce((sum, s) => sum + (s.percent || 0), 0) / graded.length)
        : null;
      return clone({
        teacher: stripPassword(teacher),
        classes: classStats,
        students,
        pending: pending.map(decorate).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)),
        submissions: submissions.map(decorate).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)),
        gradedCount: graded.length,
        avgPercent,
        bands,
        exerciseCount: db.exercises.filter((e) => classIds.includes(e.classId) || e.createdBy === teacherId).length,
        topicCount: publishedTopics.length,
      });
    },

    async admin() {
      await wait(220, 400);
      const db = getDB();
      const usersByRole = {
        student: db.users.filter((u) => u.role === 'student').length,
        teacher: db.users.filter((u) => u.role === 'teacher').length,
        admin: db.users.filter((u) => u.role === 'admin').length,
      };
      const graded = db.submissions.filter((s) => s.score != null);
      const enrichSubmission = (s) => {
        const exercise = db.exercises.find((e) => e.id === s.exerciseId);
        return {
          ...s,
          maxScore: exercise ? exercise.maxScore : 10,
          percent: exercise && s.score != null ? Math.round((s.score / exercise.maxScore) * 100) : null,
        };
      };
      const gradedEnriched = graded.map(enrichSubmission);
      const bands = [
        { label: '< 5', min: 0, max: 49.99 },
        { label: '5 – 6,4', min: 50, max: 64.99 },
        { label: '6,5 – 7,9', min: 65, max: 79.99 },
        { label: '8 – 8,9', min: 80, max: 89.99 },
        { label: '9 – 10', min: 90, max: 100 },
      ].map((band) => ({
        ...band,
        count: gradedEnriched.filter((s) => s.percent != null && s.percent >= band.min && s.percent <= band.max).length,
      }));
      const activity = db.activity.slice(0, 6).map((a) => ({
        ...a,
        actorName: (db.users.find((u) => u.id === a.actorId) || {}).name || 'Hệ thống',
      }));
      const classStats = db.classes.map((c) => {
        const students = db.users.filter((u) => u.role === 'student' && u.classId === c.id);
        const teacher = db.users.find((u) => u.id === c.teacherId);
        const subs = db.submissions.filter((s) => s.classId === c.id);
        return {
          ...c,
          studentCount: students.length,
          teacherName: teacher ? teacher.name : 'Chưa phân công',
          pendingCount: subs.filter((s) => s.status === 'pending').length,
        };
      });
      return clone({
        usersByRole,
        totalUsers: db.users.length,
        activeUsers: db.users.filter((u) => u.status === 'active').length,
        disabledUsers: db.users.filter((u) => u.status === 'disabled').length,
        classes: classStats,
        pendingSubmissions: db.submissions.filter((s) => s.status === 'pending').length,
        gradedSubmissions: graded.length,
        avgPercent: gradedEnriched.length
          ? Math.round(gradedEnriched.reduce((sum, s) => sum + (s.percent || 0), 0) / gradedEnriched.length)
          : null,
        bands,
        activity,
        topics: {
          total: db.topics.length,
          published: db.topics.filter((t) => t.status === 'published').length,
          draft: db.topics.filter((t) => t.status === 'draft').length,
          archived: db.topics.filter((t) => t.status === 'archived').length,
        },
        exercises: {
          total: db.exercises.length,
          published: db.exercises.filter((e) => e.status === 'published').length,
          draft: db.exercises.filter((e) => e.status === 'draft').length,
        },
        submissionsTotal: db.submissions.length,
        config: db.config,
      });
    },
  },
};
