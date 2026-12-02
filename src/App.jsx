import { Routes, Route, Navigate } from "react-router-dom";
import AuthLayout from "./layouts/AuthLayout";
import AppLayout from "./layouts/AppLayout";
import { Toaster } from "react-hot-toast";

const App = () => {
  return (
    <>
      <Toaster
        position="top-center"
        reverseOrder={false}
        containerStyle={{
          bottom: 50,
          right: 30,
        }}
        toastOptions={{
          duration: 3000,
          style: { borderRadius: "10px", background: "#ffffff", color: "#333333", padding: "14px 16px", fontSize: "14px", },
          success: { duration: 2500, },
          error: { duration: 4000, },
        }}
      />

      <Routes>
        {/* Protected Application */}
        <Route path="/app/*" element={<AppLayout />} />

        {/* Authentication */}
        <Route path="/auth/*" element={<AuthLayout />} />

        {/* Default Redirect */}
        <Route path="*" element={<Navigate to="/auth/login" replace />}
        />
      </Routes>
    </>
  );
};

export default App;