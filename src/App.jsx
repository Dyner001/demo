import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from './components/layout/PublicLayout.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { Landing } from './pages/public/Landing.jsx';
import { Preview } from './pages/public/Preview.jsx';
import { VideoLesson } from './pages/public/VideoLesson.jsx';
import { Login } from './pages/public/Login.jsx';
import { Register } from './pages/public/Register.jsx';
import { ForgotPassword } from './pages/public/ForgotPassword.jsx';
import { Profile } from './pages/shared/Profile.jsx';
import { Settings } from './pages/shared/Settings.jsx';
import { Forbidden, NotFound } from './pages/shared/ErrorPages.jsx';
import { StudentDashboard } from './pages/student/StudentDashboard.jsx';
import { GraphLab } from './pages/student/GraphLab.jsx';
import { Simulation } from './pages/student/Simulation.jsx';
import { ExerciseList } from './pages/student/ExerciseList.jsx';
import { ExerciseTake } from './pages/student/ExerciseTake.jsx';
import { Results } from './pages/student/Results.jsx';
import { ResultDetail } from './pages/student/ResultDetail.jsx';
import { StudentExam } from './pages/student/StudentExam.jsx';
import { TeacherDashboard } from './pages/teacher/TeacherDashboard.jsx';
import { TeacherTopics } from './pages/teacher/TeacherTopics.jsx';
import { TeacherBuilder } from './pages/teacher/TeacherBuilder.jsx';
import { TeacherExercises } from './pages/teacher/TeacherExercises.jsx';
import { TeacherGrading } from './pages/teacher/TeacherGrading.jsx';
import { TeacherGradingDetail } from './pages/teacher/TeacherGradingDetail.jsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.jsx';
import { AdminUsers } from './pages/admin/AdminUsers.jsx';
import { AdminClasses } from './pages/admin/AdminClasses.jsx';
import { AdminSettings } from './pages/admin/AdminSettings.jsx';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

const ALL_ROLES = ['student', 'teacher', 'admin'];

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="/preview" element={<Preview />} />
          <Route path="/video" element={<VideoLesson />} />
        </Route>

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route element={<ProtectedRoute roles={ALL_ROLES} />}>
          <Route element={<AppShell />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />

            <Route element={<ProtectedRoute roles={['student']} />}>
              <Route path="/student" element={<StudentDashboard />} />
              <Route path="/student/graph" element={<GraphLab />} />
              <Route path="/student/simulation" element={<Simulation />} />
              <Route path="/student/exercises" element={<ExerciseList />} />
              <Route path="/student/exercises/:id" element={<ExerciseTake />} />
              <Route path="/student/results" element={<Results />} />
              <Route path="/student/results/:id" element={<ResultDetail />} />
              <Route path="/student/exams/:id" element={<StudentExam />} />
            </Route>

            <Route element={<ProtectedRoute roles={['teacher']} />}>
              <Route path="/teacher" element={<TeacherDashboard />} />
              <Route path="/teacher/topics" element={<TeacherTopics />} />
              <Route path="/teacher/builder" element={<TeacherBuilder />} />
              <Route path="/teacher/exercises" element={<TeacherExercises />} />
              <Route path="/teacher/grading" element={<TeacherGrading />} />
              <Route path="/teacher/grading/:id" element={<TeacherGradingDetail />} />
            </Route>

            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/classes" element={<AdminClasses />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
            </Route>
          </Route>
        </Route>

        <Route path="/403" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
