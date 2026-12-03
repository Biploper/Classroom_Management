import { Refine, Authenticated } from "@refinedev/core";
import { RefineKbar, RefineKbarProvider } from "@refinedev/kbar";


import { BrowserRouter, Route, Routes, Outlet, Navigate } from "react-router";
import routerProvider, {
  UnsavedChangesNotifier,
  DocumentTitleHandler,
} from "@refinedev/react-router";
import { Home, NotebookPen, Timer, Settings } from "lucide-react";

import { dataProvider } from "./providers/data";
import { Layout } from "./components/refine-ui/layout/layout";
import { useNotificationProvider } from "./components/refine-ui/notification/use-notification-provider";
import { Toaster } from "./components/refine-ui/notification/toaster";
import { ThemeProvider } from "./components/refine-ui/theme/theme-provider";

import { authProvider } from "@/providers/auth";
import { RoleGuard, RoleRedirect } from "@/components/RoleRoutes";
import Login from "@/pages/login/Login";
import Signup from "@/pages/login/Signup";

import TeacherDashboard from "@/pages/teacher/Dashboard";
import AssignmentList from "@/pages/teacher/assignments/AssignmentList";
import AssignmentCreate from "@/pages/teacher/assignments/AssignmentCreate";

import StudentDashboard from "@/pages/student/Dashboard";
import Pomodoro from "@/pages/student/Pomodoro";
import StudentSettings from "@/pages/student/Settings";
import { GraduationCap } from "lucide-react";
import { PomodoroProvider } from "@/providers/pomodoro";
import StudentAssignments from "@/pages/student/Assignments";
import { BookOpen } from "lucide-react"; // add to your lucide import
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <RefineKbarProvider>
        <ThemeProvider>
          <Refine
              options={{
              syncWithLocation: true,
              warnWhenUnsavedChanges: true,
              projectId: "ATFVpm-U2Kvj8-9pHPBj",
              title: {
                text: "ClassroomHub", // rename to whatever your app is called
                icon: <GraduationCap className="size-5" />,
              },
            }}

            dataProvider={dataProvider}
            authProvider={authProvider}
            notificationProvider={useNotificationProvider()}
            routerProvider={routerProvider}
            resources={[
              // ---------- Teacher ----------
              {
                name: "teacher-dashboard",
                list: "/teacher",
                meta: { label: "Home", icon: <Home />, roles: ["teacher"] },
              },
              {
                // name must stay "assignments": the data provider uses it for the API URL
                name: "assignments",
                list: "/teacher/assignments",
                create: "/teacher/assignments/create",
                meta: { label: "Assignments", icon: <NotebookPen />, roles: ["teacher"] },
              },

              // ---------- Student ----------
              {
                name: "student-dashboard",
                list: "/student",
                meta: { label: "Dashboard", icon: <Home />, roles: ["student"] },
              },
              {
                name: "student-assignments",
                list: "/student/assignments",
                meta: { label: "Assignments", icon: <BookOpen />, roles: ["student"] },
              },
              {
                name: "student-pomodoro",
                list: "/student/pomodoro",
                meta: { label: "Pomodoro", icon: <Timer />, roles: ["student"] },
              },
              {
                name: "student-settings",
                list: "/student/settings",
                meta: { label: "Settings", icon: <Settings />, roles: ["student"] },
              },
            ]}
            
          >
            <Routes>
              {/* Public: logged-in users get bounced to their dashboard */}
              <Route
                element={
                  <Authenticated key="public" fallback={<Outlet />}>
                    <RoleRedirect />
                  </Authenticated>
                }
              >
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
              </Route>

              {/* Private: logged-out users go to /login */}
              <Route
                element={
                  <Authenticated key="private" fallback={<Navigate to="/login" replace />}>
                    <Outlet />
                  </Authenticated>
                }
              >
                <Route index element={<RoleRedirect />} />

                <Route path="/teacher" element={<RoleGuard role="teacher" />}>
                  <Route element={<Layout><Outlet /></Layout>}>
                    <Route index element={<TeacherDashboard />} />
                    <Route path="assignments">
                      <Route index element={<AssignmentList />} />
                      <Route path="create" element={<AssignmentCreate />} />
                    </Route>
                  </Route>
                </Route>

               <Route path="/student" element={<RoleGuard role="student" />}>
                  <Route element={<PomodoroProvider><Layout><Outlet /></Layout></PomodoroProvider>}>
                    <Route index element={<StudentDashboard />} />
                    <Route path="assignments" element={<StudentAssignments />} />
                    <Route path="pomodoro" element={<Pomodoro />} />
                    <Route path="settings" element={<StudentSettings />} />
                  </Route>
                </Route>
              </Route>

              {/* Anything unknown goes back to the right dashboard */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            <Toaster />
            <RefineKbar />
            <UnsavedChangesNotifier />
            <DocumentTitleHandler />
          </Refine>
        </ThemeProvider>
      </RefineKbarProvider>
    </BrowserRouter>
  );
}

export default App;