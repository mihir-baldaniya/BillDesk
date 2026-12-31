// Imports
import { useEffect, useRef, useState } from "react";
import {
  FiEdit3,
  FiUpload,
  FiTrash2,
} from "react-icons/fi";

// Components
import SignatureCanvas from "./SignatureCanvas";

// Image Utilities
import { compressSignature } from "../utils/imageUtils";

// Styles
import "../styles/SignatureUploader.css";

// Signature Configuration
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_OPTIMIZED_SIZE = 500000;

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function SignatureUploader({
  signatureFile = null,
  savedSignature = "",
  showSignature = false,
  loading = false,
  error = "",
  visibilityError = "",
  onChange,
  onVisibilityChange,
  onProcessingChange,
}) {
  // Component References
  const fileInput = useRef(null);
  const mountedRef = useRef(false);
  const processingRef = useRef(false);

  // Signature States
  const [preview, setPreview] = useState("");
  const [failedImage, setFailedImage] = useState("");
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [showDrawModal, setShowDrawModal] = useState(false);

  // Track Component Lifecycle
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Generate Signature Preview
  useEffect(() => {
    if (!signatureFile) {
      setPreview("");
      return;
    }

    const imageUrl = URL.createObjectURL(signatureFile);

    setPreview(imageUrl);

    return () => URL.revokeObjectURL(imageUrl);
  }, [signatureFile]);

  const signature = preview || savedSignature;
  const disabled = loading || processing;

  // Open Drawing Modal
  function handleDrawSignature() {
    if (disabled) return;

    setUploadError("");
    setShowDrawModal(true);
  }

  // Open File Selection
  function handleChooseFile() {
    if (disabled) return;

    setUploadError("");
    fileInput.current?.click();
  }

  // Validate Selected Signature
  function validateSignature(file) {
    if (!file || !file.size) {
      return "Please select a valid signature image";
    }

    if (!allowedTypes.includes(file.type)) {
      return "Only JPG, PNG and WEBP images are allowed";
    }

    if (file.size > MAX_FILE_SIZE) {
      return "Signature image must not exceed 20 MB";
    }

    return "";
  }

  // Compress Uploaded or Drawn Signature
  async function processSignature(file) {
    if (
      disabled ||
      processingRef.current
    ) {
      return false;
    }

    const validationError =
      validateSignature(file);

    if (validationError) {
      setUploadError(validationError);

      return false;
    }

    processingRef.current = true;

    try {
      setProcessing(true);
      setUploadError("");

      onProcessingChange?.(true);

      const compressedFile =
        await compressSignature(file);

      if (!mountedRef.current) {
        return false;
      }

      // Validate Optimized Signature
      if (
        !compressedFile ||
        !compressedFile.size ||
        compressedFile.size >= MAX_OPTIMIZED_SIZE
      ) {
        throw new Error(
          "Signature must be smaller than 500 KB",
        );
      }

      if (
        !["image/webp", "image/png"].includes(
          compressedFile.type,
        )
      ) {
        throw new Error(
          "Invalid optimized signature format",
        );
      }

      setFailedImage("");

      onChange(compressedFile);

      return true;
    } catch (error) {
      if (mountedRef.current) {
        setUploadError(
          error.message ||
            "Unable to process signature image",
        );
      }

      return false;
    } finally {
      processingRef.current = false;

      if (mountedRef.current) {
        setProcessing(false);
        onProcessingChange?.(false);
      }
    }
  }

  // Handle Uploaded Signature
  async function handleFileChange(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    await processSignature(file);
  }

  // Handle Drawn Signature
  async function handleDrawSave(file) {
    return await processSignature(file);
  }

  // Remove Newly Selected Signature
  function handleRemoveSignature() {
    if (disabled) return;

    onChange(null);

    setUploadError("");
    setFailedImage("");

    if (!savedSignature) {
      onVisibilityChange(false);
    }
  }

  // Update Signature Visibility
  function handleVisibilityChange(event) {
    if (disabled) return;

    onVisibilityChange(
      event.target.checked,
    );
  }

  // Frontend UI
  return (
    <>
      <section className="business-setup-card">
        {/* Section Heading */}
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiEdit3 aria-hidden="true" />
          </div>

          <h3>Business signature</h3>
        </div>

        <p className="signature-upload-description">
          Draw or upload your authorized signature
          to personalize your invoices.
        </p>

        {/* Signature Preview */}
        <div
          className="signature-upload-area"
          aria-busy={processing}
        >
          {processing ? (
            <>
              <div
                className="signature-upload-placeholder"
                role="status"
              >
                <span
                  className="signature-upload-spinner"
                  aria-hidden="true"
                />

                <strong>Processing signature...</strong>

                <small>Optimizing your image</small>
              </div>
            </>
          ) : signature && failedImage !== signature ? (
            <>
              <img
                src={signature}
                alt="Business signature"
                className="signature-preview-image"
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImage(signature)
                }
              />
            </>
          ) : (
            <>
              <div className="signature-upload-placeholder">
                <div className="signature-upload-icon">
                  <FiEdit3 aria-hidden="true" />
                </div>

                <strong>
                  {signature
                    ? "Signature preview unavailable"
                    : "Add your signature"}
                </strong>

                <small>
                  Draw a signature or upload an image.
                </small>
              </div>
            </>
          )}
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={disabled}
          hidden
        />

        {/* Signature Actions */}
        <div className="signature-upload-actions">
          <button
            type="button"
            className="signature-draw-btn"
            onClick={handleDrawSignature}
            disabled={disabled}
          >
            <FiEdit3 aria-hidden="true" />

            Draw signature
          </button>

          <button
            type="button"
            className="signature-change-btn"
            onClick={handleChooseFile}
            disabled={disabled}
          >
            <FiUpload aria-hidden="true" />

            Upload image
          </button>

          {signatureFile && (
            <button
              type="button"
              className="signature-remove-btn"
              onClick={handleRemoveSignature}
              disabled={disabled}
              aria-label="Remove selected signature"
              title="Remove selected signature"
            >
              <FiTrash2 aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Signature File Information */}
        {signatureFile ? (
          <>
            <p className="signature-file-info">
              Optimized size:{" "}
              {(signatureFile.size / 1000).toFixed(1)} KB
            </p>
          </>
        ) : (
          <>
            <p className="signature-file-info">
              JPG, PNG or WEBP up to 20 MB.
              Automatically optimized below 500 KB.
            </p>
          </>
        )}

        {/* Signature Upload Error */}
        {(uploadError || error) && (
          <small
            className="signature-upload-error"
            role="alert"
          >
            {uploadError || error}
          </small>
        )}

        {/* Signature Visibility */}
        <label className="business-visibility-option signature-visibility">
          <div className="business-visibility-content">
            <span>Show signature on invoices</span>

            <small>
              Display your signature on generated invoices.
            </small>
          </div>

          <input
            type="checkbox"
            className="business-switch"
            checked={showSignature}
            onChange={handleVisibilityChange}
            disabled={
              disabled ||
              (!signature && !showSignature)
            }
          />
        </label>

        {visibilityError && (
          <small
            className="business-field-error"
            role="alert"
          >
            {visibilityError}
          </small>
        )}
      </section>

      {/* Signature Drawing Modal */}
      {showDrawModal && (
        <SignatureCanvas
          loading={processing}
          error={uploadError}
          onClose={() => setShowDrawModal(false)}
          onSave={handleDrawSave}
        />
      )}
    </>
  );
}

export default SignatureUploader;