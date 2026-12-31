// Imports
import { BrowserRouter, Route, Routes } from "react-router-dom";
import SmoothScroll from "./shared/components/SmoothScroll";

// Application Layout
import Home from "./app/layouts/Home";
import ProtectedRoute from "./app/routes/ProtectedRoute";

// Authentication Pages
import LoginPage from "./features/auth/pages/LoginPage";
import RegisterPage from "./features/auth/pages/RegisterPage";

// Dashboard and Reports
import DashboardPage from "./features/dashboard/pages/DashboardPage";
import ReportsPage from "./features/reports/pages/ReportsPage";

// Business Pages
import BusinessSetupPage from "./features/business/pages/BusinessSetupPage";
import BusinessProfilePage from "./features/business/pages/BusinessProfilePage";

// Invoice Pages
import InvoicesPage from "./features/invoices/pages/InvoicesPage";
import InvoiceSetupPage from "./features/invoices/pages/InvoiceSetupPage";
import InvoiceEditorPage from "./features/invoices/pages/InvoiceEditorPage";
import InvoiceDetailsPage from "./features/invoices/pages/InvoiceDetailsPage";

// Products, Clients and Expenses
import ItemsPage from "./features/items/pages/ItemsPage";
import ClientsPage from "./features/clients/pages/ClientsPage";
import ExpensesPage from "./features/expenses/pages/ExpensesPage";

// Settings Pages
import SettingsPage from "./features/settings/pages/SettingsPage";
import PrivacyPolicyPage from "./features/settings/pages/PrivacyPolicyPage";

// Shared Pages
import NotFoundPage from "./shared/components/NotFoundPage";
import TermsAndConditionsPage from "./features/settings/pages/TermsAndConditionsPage";

// Styles
import "./App.css";

// Protected Application Routes
const protectedRoutes = [
  { path: "/", element: <DashboardPage /> },
  { path: "/reports", element: <ReportsPage /> },

  { path: "/business-setup", element: <BusinessSetupPage /> },
  { path: "/business-profile", element: <BusinessProfilePage /> },

  { path: "/invoices", element: <InvoicesPage /> },
  { path: "/invoices/setup", element: <InvoiceSetupPage /> },
  { path: "/invoices/new", element: <InvoiceEditorPage /> },
  { path: "/invoices/:id/edit", element: <InvoiceEditorPage /> },
  { path: "/invoices/:id", element: <InvoiceDetailsPage /> },

  { path: "/items", element: <ItemsPage /> },
  { path: "/clients", element: <ClientsPage /> },

  { path: "/settings", element: <SettingsPage /> },
  { path: "/settings/expenses", element: <ExpensesPage /> },
];

function App() {
  return (
    <>
      <BrowserRouter>
        <SmoothScroll />
        <Routes>
          <Route element={<Home />}>
            {/* Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Routes */}
            {protectedRoutes.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={
                  <ProtectedRoute>
                    {route.element}
                  </ProtectedRoute>
                }
              />
            ))}

            {/* Public Pages */}
            <Route
              path="/settings/privacy-policy"
              element={<PrivacyPolicyPage />}
            />
            {/* Terms and Conditions */}
            <Route
              path="/terms-and-conditions"
              element={<TermsAndConditionsPage />}
            />

            {/* Page Not Found */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;