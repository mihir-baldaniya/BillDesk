// Imports
import { useEffect, useRef, useState } from "react";
import { FiImage, FiUpload, FiTrash2 } from "react-icons/fi";

// Components
import LogoCropModal from "./LogoCropModal";

// Validation
import { validateBusinessLogo } from "../utils/businessValidation";

function LogoUploader({
  logoFile = null,
  savedLogo = "",
  loading = false,
  error = "",
  onChange,
}) {
  // File Input Reference
  const fileInput = useRef(null);

  // Logo States
  const [selectedFile, setSelectedFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [uploadError, setUploadError] = useState("");

  // Prepare Logo Preview
  useEffect(() => {
    if (!logoFile) {
      setLogoPreview("");
      return;
    }

    const imageUrl = URL.createObjectURL(logoFile);

    setLogoPreview(imageUrl);

    return () => {
      URL.revokeObjectURL(imageUrl);
    };
  }, [logoFile]);

  const businessLogo = logoPreview || savedLogo;

  // Open File Selection
  function handleChooseFile() {
    fileInput.current?.click();
  }

  // Validate Selected Logo
  function handleFileChange(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    const validationError = validateBusinessLogo(file);

    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError("");
    setSelectedFile(file);
  }

  // Confirm Cropped Logo
  function handleConfirmLogo(file) {
    onChange(file);

    setSelectedFile(null);
    setUploadError("");
  }

  // Remove Newly Selected Logo
  function handleRemoveLogo() {
    onChange(null);

    setUploadError("");
  }

  // Frontend UI
  return (
    <>
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiImage />
          </div>

          <h3>Business logo</h3>
        </div>

        <div className="business-step-logo-section">
          {/* Logo Preview */}
          <button
            type="button"
            className="business-step-logo-preview"
            onClick={handleChooseFile}
            disabled={loading}
            aria-label="Choose business logo"
          >
            {businessLogo ? (
              <img
                src={businessLogo}
                alt="Business logo"
              />
            ) : (
              <FiImage />
            )}
          </button>

          {/* Hidden File Input */}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={loading}
            hidden
          />

          {/* Upload Information */}
          <div className="business-step-logo-info">
            <h4>Add your logo</h4>

            <p>JPG, PNG or WEBP. Maximum file size 20 MB.</p>

            {logoFile && (
              <p>
                Optimized size: {(logoFile.size / 1000).toFixed(1)} KB
              </p>
            )}

            <div className="business-step-logo-actions">
              <button
                type="button"
                className="business-step-upload-btn"
                onClick={handleChooseFile}
                disabled={loading}
              >
                <FiUpload />

                {businessLogo
                  ? "Change logo"
                  : "Choose logo"}
              </button>

              {logoFile && (
                <button
                  type="button"
                  className="business-step-remove-btn"
                  onClick={handleRemoveLogo}
                  disabled={loading}
                  title="Remove selected logo"
                  aria-label="Remove selected logo"
                >
                  <FiTrash2 />
                </button>
              )}
            </div>
          </div>
        </div>

        {(uploadError || error) && (
          <small className="business-field-error" role="alert">
            {uploadError || error}
          </small>
        )}
      </section>

      {/* Logo Editing Modal */}
      {selectedFile && (
        <LogoCropModal
          file={selectedFile}
          onClose={() => setSelectedFile(null)}
          onConfirm={handleConfirmLogo}
        />
      )}
    </>
  );
}

export default LogoUploader;