// Imports
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Modal } from "react-bootstrap";
import axios from "axios";
import "../styles/BusinessProfilePage.css";
const API_URL = import.meta.env.VITE_API_URL;

// Business profile field configuration
const sections = [
  {
    title: "Business Information",
    fields: [
      ["businessName", "Business Name"],
      ["phone", "Phone Number", "tel"],
      ["email", "Business Email", "email"],
      ["address", "Business Address", "textarea"],
      ["city", "City"],
      ["state", "State"],
      ["country", "Country"],
    ],
  },
  {
    title: "Tax Information",
    fields: [
      ["taxLabel", "Tax Label"],
      ["taxNumber", "Tax Number"],
    ],
  },
  {
    title: "Payment Information",
    fields: [
      ["upiId", "UPI ID"],
      ["bankName", "Bank Name"],
      ["accountNumber", "Account Number"],
      ["ifscSwiftCode", "IFSC / SWIFT Code"],
    ],
  },
  {
    title: "Invoice Preferences",
    fields: [
      ["documentLabel", "Document Label"],
      ["customLabel", "Custom Label"],
      ["defaultCurrency", "Default Currency"],
      ["invoiceLanguage", "Invoice Language"],
    ],
  },
];

function BusinessProfilePage() {
  const { user, token, refreshBusinessLogo } = useOutletContext();

  // Business information and invoice options
  const [details, setDetails] = useState(null);
  const [formData, setFormData] = useState({});
  const [options, setOptions] = useState(null);

  // Image selection
  const [logoFile, setLogoFile] = useState(null);
  const [signatureFile, setSignatureFile] = useState(null);

  // Page and update states
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // Response messages
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  // Load business information and invoice options
  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setLoadError("");

    const config = {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    };

    Promise.all([
      axios.get(`${API_URL}/details`, config),
      axios.get(`${API_URL}/details/options`, config),
    ])
      .then(([detailsResponse, optionsResponse]) => {
        if (!detailsResponse.data.status) {
          throw new Error(detailsResponse.data.message);
        }

        if (!optionsResponse.data.status) {
          throw new Error(optionsResponse.data.message);
        }

        setDetails(detailsResponse.data.data);
        setFormData(detailsResponse.data.data);
        setOptions(optionsResponse.data.data);
      })
      .catch((error) => {
        if (axios.isCancel(error)) return;

        setLoadError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load business profile.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [token, refresh]);

  // Enable edit mode
  const handleEdit = () => {
    setFormData({ ...details });
    setEditing(true);
    setError("");
    setNotice("");
  };

  // Update form values
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Validate selected image
  const handleImageChange = (event, setImage) => {
    const file = event.target.files[0];

    if (!file) return;

    event.target.value = "";

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 1024 * 1024) {
      setError("Image size must not exceed 1 MB.");
      return;
    }

    setImage(file);
    setError("");
  };

  // Cancel editing and restore saved information
  const handleCancel = () => {
    setFormData({ ...details });
    setLogoFile(null);
    setSignatureFile(null);
    setEditing(false);
    setError("");
    setNotice("");
  };

  // Open confirmation after form validation
  const handleSave = (event) => {
    event.preventDefault();

    if (!editing) return;

    if (details.termsVersion !== options.termsVersion) {
      setError(
        "Please accept the updated terms and conditions before updating.",
      );
      return;
    }

    setError("");
    setShowConfirm(true);
  };

  // Update business information after confirmation
  const handleUpdate = () => {
    if (saving) return;

    setSaving(true);
    setError("");

    const updateData = new FormData();

    // Send only allowed business fields
    sections.forEach((section) => {
      section.fields.forEach(([name]) => {
        updateData.append(name, formData[name] ?? "");
      });
    });

    updateData.append("termsAccepted", details.termsAccepted);
    updateData.append("termsVersion", details.termsVersion);

    // Upload images only when replaced
    if (logoFile) {
      updateData.append("businessLogo", logoFile);
    }

    if (signatureFile) {
      updateData.append("signature", signatureFile);
    }

    axios
      .put(`${API_URL}/details`, updateData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        if (response.data.status) {
          setNotice(response.data.message);
          setEditing(false);
          setLogoFile(null);
          setSignatureFile(null);

          // Refresh profile and navbar logo
          setRefresh((previous) => previous + 1);
          refreshBusinessLogo?.();
        } else {
          setError(response.data.message);
        }
      })
      .catch((error) => {
        setError(
          error.response?.data?.message ||
            "Unable to update business information.",
        );
      })
      .finally(() => {
        setSaving(false);
        setShowConfirm(false);
      });
  };

  // Loading state
  if (loading) {
    return (
      <>
        <div className="auth-status">
          Loading business profile...
        </div>
      </>
    );
  }

  // Profile loading error
  if (loadError) {
    return (
      <>
        <div className="auth-status">
          {notice && <p>{notice}</p>}
          <p>{loadError}</p>

          <button onClick={() => setRefresh(refresh + 1)}>
            Try Again
          </button>
        </div>
      </>
    );
  }

  if (!details || !options) {
    return (
      <>
        <div className="auth-status">
          Business details not found.
        </div>
      </>
    );
  }

  // Select currently displayed information
  const profile = editing ? formData : details;

  // Prepare dropdown options
  const selectOptions = {
    documentLabel: options.documentLabels.map((label) => ({
      code: label,
      name: label,
    })),
    defaultCurrency: options.currencies,
    invoiceLanguage: options.languages,
  };

  // Frontend UI
  return (
    <>
      <main className="business-profile-page">
        <div className="business-profile-container">

          <div className="business-profile-heading">
            <h1>My Business Profile</h1>
            <p>View and manage your business information.</p>
          </div>

          {error && (
            <div className="business-profile-error" role="alert">
              {error}
            </div>
          )}

          {notice && (
            <div className="business-profile-notice" role="status">
              {notice}
            </div>
          )}

          <form onSubmit={handleSave}>

            {/* Account Information */}
            <section className="business-profile-card">
              <div className="business-profile-header">

                <div className="business-profile-avatar">
                  <ProfileImage
                    file={logoFile}
                    imageUrl={details.businessLogo}
                    alt="Business Logo"
                    fallback={profile.businessName?.charAt(0).toUpperCase()}
                  />
                </div>

                <div className="business-profile-identity">
                  <h2>{profile.businessName}</h2>
                  <p>{user?.name}</p>
                  <p>{user?.email}</p>
                </div>

              </div>

              {editing && (
                <div className="business-profile-upload">
                  <label htmlFor="businessLogo">
                    Change Business Logo
                  </label>

                  <input
                    type="file"
                    id="businessLogo"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={saving}
                    onChange={(event) =>
                      handleImageChange(event, setLogoFile)
                    }
                  />

                  <small>JPG, PNG or WEBP. Maximum 1 MB.</small>

                  {logoFile && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setLogoFile(null)}
                    >
                      Cancel image change
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Business Information Sections */}
            {sections.map((section) => (
              <section
                className="business-profile-card"
                key={section.title}
              >
                <h3>{section.title}</h3>

                <div className="business-profile-grid">

                  {section.fields.map(([name, label, type]) => {
                    if (name === "customLabel") {
                      if (profile.documentLabel !== "Custom") {
                        return null;
                      }
                    }

                    return (
                      <ProfileField
                        key={name}
                        name={name}
                        label={label}
                        type={type}
                        value={profile[name]}
                        editing={editing}
                        saving={saving}
                        onChange={handleChange}
                        options={selectOptions[name]}
                        required={[
                          "businessName",
                          "phone",
                          "customLabel",
                        ].includes(name)}
                      />
                    );
                  })}

                </div>
              </section>
            ))}

            {/* Business Signature */}
            <section className="business-profile-card">
              <h3>Business Signature</h3>

              <div className="business-profile-signature">
                <ProfileImage
                  file={signatureFile}
                  imageUrl={details.signature}
                  alt="Business Signature"
                  fallback="Signature not uploaded"
                />
              </div>

              {editing && (
                <div className="business-profile-upload">
                  <label htmlFor="signature">
                    Change Signature
                  </label>

                  <input
                    type="file"
                    id="signature"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={saving}
                    onChange={(event) =>
                      handleImageChange(event, setSignatureFile)
                    }
                  />

                  <small>JPG, PNG or WEBP. Maximum 1 MB.</small>

                  {signatureFile && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setSignatureFile(null)}
                    >
                      Cancel image change
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Profile Action Buttons */}
            <div className="business-profile-actions">

              {editing ? (
                <>
                  <button
                    type="button"
                    className="business-profile-cancel-btn"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="business-profile-save-btn"
                    disabled={saving}
                  >
                    <ProfileIcon path="M20 6 9 17l-5-5" />
                    Save Changes
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="business-profile-update-btn"
                  onClick={handleEdit}
                >
                  <ProfileIcon path="m14 5 5 5M4 20l4-1L20 7l-4-4L4 15Z" />
                  Update Information
                </button>
              )}

            </div>

          </form>

        </div>
      </main>

      {/* Update Confirmation Modal */}
      <Modal
        show={showConfirm}
        onHide={() => {
          if (!saving) setShowConfirm(false);
        }}
        centered
        size="sm"
        className="logout-confirm-modal"
        backdrop={saving ? "static" : true}
        keyboard={!saving}
      >
        <Modal.Body>

          <div className="logout-confirm-icon">
            <ProfileIcon
              size={26}
              path="m14 5 5 5M4 20l4-1L20 7l-4-4L4 15Z"
            />
          </div>

          <h3>Confirm Update</h3>

          <p>
            Are you sure you want to update your business information?
          </p>

          <div className="logout-confirm-actions">

            <button
              type="button"
              className="logout-cancel-btn"
              onClick={() => setShowConfirm(false)}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="button"
              className="logout-yes-btn"
              onClick={handleUpdate}
              disabled={saving}
            >
              {saving ? "Updating..." : "Yes, Update"}
            </button>

          </div>

        </Modal.Body>
      </Modal>
    </>
  );
}

// Reusable read-only and editable field
function ProfileField({
  name,
  label,
  type = "text",
  value,
  editing,
  saving,
  options,
  required,
  onChange,
}) {
  const selectedOption = options?.find(
    (option) => option.code === value,
  );

  const displayValue = selectedOption?.name || value || "Not provided";

  return (
    <>
      <div className="business-profile-field">
        <label htmlFor={editing ? name : undefined}>
          {label}
        </label>

        {!editing ? (
          <p>{displayValue}</p>
        ) : options ? (
          <select
            id={name}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            disabled={saving}
            required={required}
          >
            {options.map((option) => (
              <option key={option.code} value={option.code}>
                {option.name}
              </option>
            ))}
          </select>
        ) : type === "textarea" ? (
          <textarea
            id={name}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            disabled={saving}
            maxLength={500}
            rows={3}
          />
        ) : (
          <input
            type={type}
            id={name}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            disabled={saving}
            required={required}
            maxLength={500}
          />
        )}

      </div>
    </>
  );
}

// Display saved image or selected image preview
function ProfileImage({ file, imageUrl, alt, fallback }) {
  const [preview, setPreview] = useState("");
  const [failedImage, setFailedImage] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const image = file ? preview : imageUrl;

  return (
    <>
      {image ? (
        failedImage === image ? (
          <span>Image unavailable</span>
        ) : (
          <img
            src={image}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailedImage(image)}
          />
        )
      ) : (
        <span>{fallback}</span>
      )}
    </>
  );
}

// Reusable SVG icon
function ProfileIcon({ path, size = 18 }) {
  return (
    <>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </>
  );
}

export default BusinessProfilePage;