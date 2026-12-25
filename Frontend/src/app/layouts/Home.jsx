// Imports
import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { signOut } from "firebase/auth";

// Configuration
import { auth } from "../../config/firebase";

// Shared Components
import StoreNavbar from "../../shared/components/StoreNavbar";
import PageTransition from "../../shared/components/PageTransition";
import Footer from "../../shared/components/Footer";

// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY;

// Routes Without Footer
const hiddenFooterRoutes = ["/login", "/register"];

function Home() {
  const navigate = useNavigate();
  const location = useLocation();

  // Authentication States
  const [token, setToken] = useState(
    localStorage.getItem(TOKEN_KEY) || "",
  );

  const [user, setUser] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(Boolean(token));
  const [profileError, setProfileError] = useState("");

  // Business Logo States
  const [businessLogo, setBusinessLogo] = useState("");
  const [logoRefresh, setLogoRefresh] = useState(0);

  // Footer Visibility
  const showFooter = !hiddenFooterRoutes.includes(location.pathname);

  // Load Authenticated User Profile
  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoadingProfile(false);
      return;
    }

    let active = true;

    setLoadingProfile(true);
    setProfileError("");

    axios
      .post(
        `${API_URL}/user/myprofile`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      .then((response) => {
        if (!active) return;

        if (response.data.status) {
          setUser(response.data.data);
        } else {
          setProfileError(
            response.data.message || "User not found.",
          );
        }
      })
      .catch((error) => {
        if (!active) return;

        setProfileError(
          error.response?.data?.message ||
            "Unable to load user profile.",
        );

        const status = error.response?.status;

        // Clear Invalid or Expired Authentication
        if ([401, 403, 404].includes(status)) {
          localStorage.removeItem(TOKEN_KEY);

          setToken("");
          setUser(null);
          setBusinessLogo("");

          signOut(auth).catch(() => {
            console.log("Firebase sign-out failed");
          });

          navigate("/login", { replace: true });
        }
      })
      .finally(() => {
        if (active) {
          setLoadingProfile(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token, navigate]);

  // Load and Refresh Business Logo
  useEffect(() => {
    if (!token) {
      setBusinessLogo("");
      return;
    }

    let active = true;

    const loadBusinessLogo = () => {
      axios
        .get(`${API_URL}/details/status`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        .then((response) => {
          if (!active) return;

          if (response.data.status) {
            setBusinessLogo(
              response.data.data.businessLogo || "",
            );
          }
        })
        .catch(() => {
          if (active) {
            console.log("Unable to load business logo");
          }
        });
    };

    loadBusinessLogo();

    // Refresh Temporary Cloudinary Image URL
    const interval = setInterval(
      loadBusinessLogo,
      4 * 60 * 1000,
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token, location.pathname, logoRefresh]);

  // Refresh Navbar Logo After Business Update
  const refreshBusinessLogo = () => {
    setLogoRefresh((previous) => previous + 1);
  };

  // Store Authentication After Successful Login
  const login = (accessToken, userData) => {
    localStorage.setItem(TOKEN_KEY, accessToken);

    setToken(accessToken);
    setUser(userData);
    setBusinessLogo("");
    setProfileError("");
  };

  // Clear Authentication After Logout
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);

    setToken("");
    setUser(null);
    setBusinessLogo("");
    setProfileError("");
    setLoadingProfile(false);

    signOut(auth)
      .catch(() => {
        console.log("Firebase sign-out failed");
      })
      .finally(() => {
        navigate("/login", { replace: true });
      });
  };

  // Application Layout
  return (
    <>
      {/* Application Navbar */}
      <StoreNavbar
        user={user}
        token={token}
        logout={logout}
        businessLogo={businessLogo}
      />

      {/* Page Content with Transition */}
      <PageTransition key={location.pathname}>
        <Outlet
          context={{
            user,
            token,
            loadingProfile,
            profileError,
            login,
            logout,
            businessLogo,
            refreshBusinessLogo,
          }}
        />
      </PageTransition>

      {/* Application Footer */}
      {showFooter && <Footer />}
    </>
  );
}

export default Home;