import { BrowserRouter, Routes, Route, Navigate, redirect, Outlet } from "react-router-dom" // Import Navigate
import Login from "./login"
import Home from "./home"
import UpdateProfile from "./updateProfile"
import UserManage from "./userManage"
import TaskDetail from "./taskDetailScreen"
import { ProtectedRoute } from "./Component/protectedRoute"
import { AdminRoute } from "./Component/adminRoute"
import { AuthProvider } from "./hooks/useAuth"

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/updateProfile"
          element={
            <ProtectedRoute>
              <UpdateProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/userManage"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <UserManage />
              </AdminRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/task/:taskId"
          element={
            <ProtectedRoute>
              <TaskDetail />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/login" replace />} />{" "}
      </Routes>{" "}
    </AuthProvider>
  )
}

export default App
