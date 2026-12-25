import { Link } from "react-router-dom";
import "../styles/NotFoundPage.css";
function NotFoundPage() {
  return (
    <>
      <main className="not-found-page">
        <div className="not-found-card">

          <h1>404</h1>

          <h2>Page Not Found</h2>

          <p>
            The page you are looking for doesn't exist or may have
            been moved.
          </p>

          <Link to="/" className="not-found-home-btn">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 10 9-7 9 7" />
              <path d="M5 9v12h14V9" />
              <path d="M9 21v-8h6v8" />
            </svg>

            Back to Home
          </Link>

        </div>
      </main>
    </>
  );
}

export default NotFoundPage;