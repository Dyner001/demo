export const ROLE_HOME = {
  student: '/student',
  teacher: '/teacher',
  admin: '/admin',
};

export const homePathForRole = (role) => ROLE_HOME[role] || '/';
