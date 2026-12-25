// Router
import { BrowserRouter, Route, Routes } from "react-router-dom";

// Application Layout and Route Protection
import Home from "./app/layouts/Home";
import ProtectedRoute from "./app/routes/ProtectedRoute";

// Authentication Pages
import LoginPage from "./features/auth/pages/LoginPage";
import RegisterPage from "./features/auth/pages/RegisterPage";

// Dashboard Page
import DashboardPage from "./features/dashboard/pages/DashboardPage";

// Business Pages
import BusinessSetupPage from "./features/business/pages/BusinessSetupPage";
import BusinessProfilePage from "./features/business/pages/BusinessProfilePage";

// Products and Clients Pages
import ItemsPage from "./features/items/pages/ItemsPage";
import ClientsPage from "./features/clients/pages/ClientsPage";

// Expenses Page
import ExpensesPage from "./features/expenses/pages/ExpensesPage";

// Settings Pages
import SettingsPage from "./features/settings/pages/SettingsPage";
import PrivacyPolicyPage from "./features/settings/pages/PrivacyPolicyPage";

// Shared Pages
import NotFoundPage from "./shared/components/NotFoundPage";

// Application Styles
import "./App.css";

function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          {/* Main Application Layout */}
          <Route element={<Home />}>
            {/* Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />

            <Route path="/register" element={<RegisterPage />} />

            {/* Dashboard Route */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Business Setup Route */}
            <Route
              path="/business-setup"
              element={
                <ProtectedRoute>
                  <BusinessSetupPage />
                </ProtectedRoute>
              }
            />

            {/* Business Profile Route */}
            <Route
              path="/business-profile"
              element={
                <ProtectedRoute>
                  <BusinessProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Products and Services Route */}
            <Route
              path="/items"
              element={
                <ProtectedRoute>
                  <ItemsPage />
                </ProtectedRoute>
              }
            />

            {/* Clients Route */}
            <Route
              path="/clients"
              element={
                <ProtectedRoute>
                  <ClientsPage />
                </ProtectedRoute>
              }
            />

            {/* Settings Route */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Settings - Expenses Route */}
            <Route
              path="/settings/expenses"
              element={
                <ProtectedRoute>
                  <ExpensesPage />
                </ProtectedRoute>
              }
            />

            {/* Settings - Privacy Policy Route */}
            <Route
              path="/settings/privacy-policy"
              element={<PrivacyPolicyPage />}
            />

            {/* Page Not Found Route */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;