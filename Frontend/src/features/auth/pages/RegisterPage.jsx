// Imports
import { useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import axios from "axios";
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../../../config/firebase";
import "../styles/LoginPage.css";
import "../styles/RegisterPage.css";

// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;

function RegisterPage() {
  // Navigation and Authentication Context
  const navigate = useNavigate();
  const { user, token, login } = useOutletContext();

  // Store registration form values
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  // Update registration form values
  const handleChange = (event) => {
    setNewUser({
      ...newUser,
      [event.target.name]: event.target.value,
    });
  };

  // Register using email and password
  const handleRegister = (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    axios
      .post(`${API_URL}/user/register`, newUser)
      .then((response) => {
        if (response.data.status) {
          navigate("/login", {
            replace: true,
            state: {
              notice: "Account created successfully. Please log in.",
            },
          });
        } else {
          setError(response.data.message || "Registration failed.");
        }
      })
      .catch((error) => {
        console.error("Registration Status:", error.response?.status);
        console.error(
          "Registration Error:",
          error.response?.data?.message || error.message,
        );

        setError(
          error.response?.data?.message || "Registration failed.",
        );
      })
      .finally(() => {
        setSaving(false);
      });
  };

  // Register or login using Google
  const handleGoogleRegister = () => {
    setGoogleLoading(true);
    setError("");

    signInWithPopup(auth, googleProvider)
      .then((result) => {
        return result.user.getIdToken();
      })
      .then((firebaseToken) => {
        return axios.post(
          `${API_URL}/user/google`,
          {},
          {
            headers: {
              Authorization: `Bearer ${firebaseToken}`,
            },
          },
        );
      })
      .then((response) => {
        if (response.data.status) {
          login(response.data.token, response.data.data);
          navigate("/", { replace: true });
        } else {
          throw new Error(
            response.data.message || "Google registration failed.",
          );
        }
      })
      .catch((error) => {
        setError(
          error.response?.data?.message ||
            error.message ||
            "Google registration failed.",
        );

        return signOut(auth).catch((error) => {
          console.log("Firebase sign-out failed:", error.message);
        });
      })
      .finally(() => {
        setGoogleLoading(false);
      });
  };

  // Redirect authenticated users
  if (token && user) {
    return (
      <>
        <Navigate to="/" replace />
      </>
    );
  }

  // Frontend UI
  return (
    <>
      <main className="login-page register-page">
        <div className="login-card register-card">

          {/* Left Branding Section */}
          <section className="login-brand-section">
            <div className="login-brand">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                <path d="M14 2v6h6" />
                <path d="M8 13h8" />
                <path d="M8 17h6" />
              </svg>

              <span>BillQuick</span>
            </div>

            <div className="login-brand-content">
              <h1>Start managing your business smarter.</h1>

              <svg
                className="login-brand-decoration"
                width="190"
                height="24"
                viewBox="0 0 190 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 18C58 2 126 2 186 12"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </section>

          {/* Right Registration Form Section */}
          <section className="login-form-section">
            <div className="login-form-container">
              <div className="login-heading">
                <h2>Create an account</h2>
                <p>Get started with BillQuick today.</p>
              </div>

              {/* Google Registration Button */}
              <button
                type="button"
                className="login-google-btn"
                onClick={handleGoogleRegister}
                disabled={saving || googleLoading}
              >
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.2 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.23 5.48-4.74 7.18l7.73 6C44.44 38.04 46.98 31.9 46.98 24.55Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.28-3.13.78-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-10.12l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                  />
                </svg>

                {googleLoading
                  ? "Connecting..."
                  : "Continue with Google"}
              </button>

              <div className="login-divider">
                <span />
                <p>Or register with email</p>
                <span />
              </div>

              {/* Error Message */}
              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              {/* Registration Form */}
              <form onSubmit={handleRegister}>

                {/* Full Name Input */}
                <div className="login-form-group">
                  <label htmlFor="name">Full Name</label>

                  <div className="login-input-wrapper">
                    <svg
                      className="login-input-icon"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                    </svg>

                    <input
                      type="text"
                      id="name"
                      name="name"
                      placeholder="Enter your full name"
                      value={newUser.name}
                      onChange={handleChange}
                      autoComplete="name"
                      disabled={saving || googleLoading}
                      required
                    />
                  </div>
                </div>

                {/* Email Input */}
                <div className="login-form-group">
                  <label htmlFor="email">Email</label>

                  <div className="login-input-wrapper">
                    <svg
                      className="login-input-icon"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>

                    <input
                      type="email"
                      id="email"
                      name="email"
                      placeholder="Enter your email"
                      value={newUser.email}
                      onChange={handleChange}
                      autoComplete="email"
                      disabled={saving || googleLoading}
                      required
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="login-form-group">
                  <label htmlFor="password">Password</label>

                  <div className="login-input-wrapper">
                    <svg
                      className="login-input-icon"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="4" y="11" width="16" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      <path d="M12 15v2" />
                    </svg>

                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      name="password"
                      placeholder="Create a password"
                      value={newUser.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                      minLength={8}
                      disabled={saving || googleLoading}
                      required
                    />

                    {/* Show or Hide Password */}
                    <button
                      type="button"
                      className="login-password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                        <circle cx="12" cy="12" r="3" />

                        {showPassword && (
                          <path d="m3 3 18 18" />
                        )}
                      </svg>
                    </button>
                  </div>

                  <p className="register-password-hint">
                    Password must contain at least 8 characters.
                  </p>
                </div>

                {/* Registration Button */}
                <button
                  type="submit"
                  className="login-submit-btn"
                  disabled={saving || googleLoading}
                >
                  {saving ? "Creating account..." : "Create Account"}
                </button>
              </form>

              {/* Login Link */}
              <p className="login-register-text">
                Already have an account?{" "}
                <Link to="/login">Log in</Link>
              </p>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

export default RegisterPage;