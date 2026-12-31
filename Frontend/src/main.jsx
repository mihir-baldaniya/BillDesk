// Imports
import { createRoot } from "react-dom/client";

// Bootstrap Styles
import "bootstrap/dist/css/bootstrap.min.css";

// Font Styles
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";

// Smooth Scroll Styles
import "lenis/dist/lenis.css";

// Global Styles
import "./styles/tokens.css";
import "./index.css";

// Application
import App from "./App";

// Render Application
createRoot(document.getElementById("root")).render(<App />);