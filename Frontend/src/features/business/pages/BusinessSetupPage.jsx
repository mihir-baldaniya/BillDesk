import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import axios from "axios";
import "../styles/BusinessSetupPage.css";
const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY;

// Initial Business Information
const initialDetails = {
  businessName: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  country: "",
  taxLabel: "",
  taxNumber: "",
  upiId: "",
  bankName: "",
  accountNumber: "",
  ifscSwiftCode: "",
  documentLabel: "Invoice",
  customLabel: "",
  defaultCurrency: "INR",
  invoiceLanguage: "en",
  termsAccepted: false,
};

// Business Setup Page
function BusinessSetupPage() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [details, setDetails] = useState(initialDetails);
  const [options, setOptions] = useState(null);

  const [businessLogo, setBusinessLogo] = useState(null);
  const [signature, setSignature] = useState(null);

  const [logoPreview, setLogoPreview] = useState("");
  const [signaturePreview, setSignaturePreview] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem(TOKEN_KEY);

  // Get Invoice Options
  useEffect(() => {
    const controller = new AbortController();

    axios
      .get(`${API_URL}/details/options`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      })
      .then((response) => {
        const data = response.data.data;

        setOptions(data);

        setDetails((previous) => ({
          ...previous,
          documentLabel: data.defaultDocumentLabel,
          defaultCurrency: data.defaultCurrency,
          invoiceLanguage: data.defaultLanguage,
        }));
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          setError(
            error.response?.data?.message ||
              "Unable to load business settings.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [token]);

  // Business Logo Preview
  useEffect(() => {
    if (!businessLogo) {
      setLogoPreview("");
      return;
    }

    const url = URL.createObjectURL(businessLogo);

    setLogoPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [businessLogo]);

  // Signature Preview
  useEffect(() => {
    if (!signature) {
      setSignaturePreview("");
      return;
    }

    const url = URL.createObjectURL(signature);

    setSignaturePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [signature]);

  // Handle Form Input
  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setDetails((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  // Validate Uploaded Image
  function handleImageChange(event, setImage) {
    const file = event.target.files[0];

    if (!file) {
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      setError("Image size must not exceed 1 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setImage(file);
  }

  // Submit Business Details
  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!details.termsAccepted) {
      setError("Please accept the terms and conditions.");
      return;
    }

    if (!options) {
      setError("Business settings are not available.");
      return;
    }

    if (saving) {
      return;
    }

    const formData = new FormData();

    for (const field in details) {
      formData.append(field, details[field]);
    }

    formData.append("termsVersion", options.termsVersion);

    if (businessLogo) {
      formData.append("businessLogo", businessLogo);
    }

    if (signature) {
      formData.append("signature", signature);
    }

    setSaving(true);

    axios
      .post(`${API_URL}/details`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        if (response.data.status) {
          navigate("/", { replace: true });
        } else {
          setError(response.data.message);
        }
      })
      .catch((error) => {
        setError(
          error.response?.data?.message || "Unable to save business details.",
        );
      })
      .finally(() => {
        setSaving(false);
      });
  }

  return (
    <>
      <motion.main
        className="business-setup-page"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.45 }}
      >
        <div className="business-setup-header">
          <h1>Set Up Your Business</h1>
          <p>Add your business information to create professional invoices.</p>
        </div>

        {loading ? (
          <div className="business-loading">Loading business settings...</div>
        ) : (
          <form className="business-form" onSubmit={handleSubmit}>
            {/* Business Information */}
            <section className="business-card">
              <div className="business-section-heading">
                <h2>Business Information</h2>
                <p>Enter your company details and contact information.</p>
              </div>

              <div className="business-logo-section">
                <label className="business-image-upload" htmlFor="businessLogo">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Business logo preview" />
                  ) : (
                    <span>Upload Logo</span>
                  )}
                </label>

                <input
                  id="businessLogo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) =>
                    handleImageChange(event, setBusinessLogo)
                  }
                  hidden
                />

                <div className="business-upload-info">
                  <h3>Business Logo</h3>
                  <p>JPG, PNG or WEBP. Maximum 1 MB.</p>

                  {businessLogo && (
                    <button
                      type="button"
                      className="business-remove-image"
                      onClick={() => {
                        setBusinessLogo(null);
                        document.getElementById("businessLogo").value = "";
                      }}
                    >
                      Remove Logo
                    </button>
                  )}
                </div>
              </div>

              <div className="business-form-grid">
                <div className="business-field">
                  <label htmlFor="businessName">Business Name *</label>
                  <input
                    id="businessName"
                    name="businessName"
                    value={details.businessName}
                    onChange={handleChange}
                    placeholder="Enter business name"
                    maxLength={500}
                    required
                  />
                </div>

                <div className="business-field">
                  <label htmlFor="phone">Phone Number *</label>
                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    value={details.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    maxLength={25}
                    required
                  />
                </div>

                <div className="business-field business-full-width">
                  <label htmlFor="email">Business Email</label>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    value={details.email}
                    onChange={handleChange}
                    placeholder="business@example.com"
                    maxLength={500}
                  />
                </div>

                <div className="business-field business-full-width">
                  <label htmlFor="address">Business Address</label>
                  <textarea
                    id="address"
                    name="address"
                    value={details.address}
                    onChange={handleChange}
                    placeholder="Enter your business address"
                    maxLength={500}
                    rows={3}
                  />
                </div>

                <div className="business-field">
                  <label htmlFor="city">City</label>
                  <input
                    id="city"
                    name="city"
                    value={details.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    maxLength={500}
                  />
                </div>

                <div className="business-field">
                  <label htmlFor="state">State</label>
                  <input
                    id="state"
                    name="state"
                    value={details.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    maxLength={500}
                  />
                </div>

                <div className="business-field business-full-width">
                  <label htmlFor="country">Country</label>
                  <input
                    id="country"
                    name="country"
                    value={details.country}
                    onChange={handleChange}
                    placeholder="Enter country"
                    maxLength={500}
                  />
                </div>
              </div>
            </section>

            {/* Tax Information */}
            <section className="business-card">
              <div className="business-section-heading">
                <h2>Tax Information</h2>
                <p>Add your business tax registration details.</p>
              </div>

              <div className="business-form-grid">
                <div className="business-field">
                  <label htmlFor="taxLabel">Tax Label</label>
                  <input
                    id="taxLabel"
                    name="taxLabel"
                    value={details.taxLabel}
                    onChange={handleChange}
                    placeholder="GST, VAT, Tax ID"
                    maxLength={500}
                  />
                </div>

                <div className="business-field">
                  <label htmlFor="taxNumber">Tax Number</label>
                  <input
                    id="taxNumber"
                    name="taxNumber"
                    value={details.taxNumber}
                    onChange={handleChange}
                    placeholder="Enter tax number"
                    maxLength={500}
                  />
                </div>
              </div>
            </section>

            {/* Payment Information */}
            <section className="business-card">
              <div className="business-section-heading">
                <h2>Payment Information</h2>
                <p>Add payment details for your invoices.</p>
              </div>

              <div className="business-form-grid">
                <div className="business-field">
                  <label htmlFor="upiId">UPI ID</label>
                  <input
                    id="upiId"
                    name="upiId"
                    value={details.upiId}
                    onChange={handleChange}
                    placeholder="business@upi"
                    maxLength={500}
                  />
                </div>

                <div className="business-field">
                  <label htmlFor="bankName">Bank Name</label>
                  <input
                    id="bankName"
                    name="bankName"
                    value={details.bankName}
                    onChange={handleChange}
                    placeholder="Enter bank name"
                    maxLength={500}
                  />
                </div>

                <div className="business-field">
                  <label htmlFor="accountNumber">Account Number</label>
                  <input
                    id="accountNumber"
                    name="accountNumber"
                    value={details.accountNumber}
                    onChange={handleChange}
                    placeholder="Enter account number"
                    maxLength={500}
                  />
                </div>

                <div className="business-field">
                  <label htmlFor="ifscSwiftCode">IFSC / SWIFT Code</label>
                  <input
                    id="ifscSwiftCode"
                    name="ifscSwiftCode"
                    value={details.ifscSwiftCode}
                    onChange={handleChange}
                    placeholder="Enter IFSC or SWIFT code"
                    maxLength={500}
                  />
                </div>
              </div>
            </section>

            {/* Invoice Preferences */}
            <section className="business-card">
              <div className="business-section-heading">
                <h2>Invoice Preferences</h2>
                <p>Customize your default invoice settings.</p>
              </div>

              <div className="business-form-grid">
                <div className="business-field business-full-width">
                  <label htmlFor="documentLabel">Document Label</label>
                  <select
                    id="documentLabel"
                    name="documentLabel"
                    value={details.documentLabel}
                    onChange={handleChange}
                  >
                    {options?.documentLabels.map((label) => (
                      <option key={label} value={label}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                {details.documentLabel === "Custom" && (
                  <div className="business-field business-full-width">
                    <label htmlFor="customLabel">Custom Label *</label>
                    <input
                      id="customLabel"
                      name="customLabel"
                      value={details.customLabel}
                      onChange={handleChange}
                      placeholder="Enter custom document label"
                      maxLength={500}
                      required
                    />
                  </div>
                )}

                <div className="business-field">
                  <label htmlFor="defaultCurrency">Default Currency</label>
                  <select
                    id="defaultCurrency"
                    name="defaultCurrency"
                    value={details.defaultCurrency}
                    onChange={handleChange}
                  >
                    {options?.currencies.map((currency) => (
                      <option key={currency.code} value={currency.code}>
                        {currency.symbol} - {currency.name} ({currency.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="business-field">
                  <label htmlFor="invoiceLanguage">Invoice Language</label>
                  <select
                    id="invoiceLanguage"
                    name="invoiceLanguage"
                    value={details.invoiceLanguage}
                    onChange={handleChange}
                  >
                    {options?.languages.map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Business Signature */}
            <section className="business-card">
              <div className="business-section-heading">
                <h2>Business Signature</h2>
                <p>Upload a signature for your business documents.</p>
              </div>
              <label className="business-signature-upload" htmlFor="signature">
                {signaturePreview ? (
                  <img src={signaturePreview} alt="Signature preview" />
                ) : (
                  <>
                    <span>Upload Signature</span>
                    <small>JPG, PNG or WEBP · Maximum 1 MB</small>
                  </>
                )}
              </label>
              +
              <input
                id="signature"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => handleImageChange(event, setSignature)}
                hidden
              />
              {signature && (
                <button
                  type="button"
                  className="business-remove-image"
                  onClick={() => {
                    setSignature(null);
                    document.getElementById("signature").value = "";
                  }}
                >
                  Remove Signature
                </button>
              )}
            </section>

            {/* Terms and Final Submission */}
            <section className="business-card business-submit-card">
              <div className="business-terms">
                <input
                  id="termsAccepted"
                  type="checkbox"
                  name="termsAccepted"
                  checked={details.termsAccepted}
                  onChange={handleChange}
                  required
                />

                <label htmlFor="termsAccepted">
                  I have read and agree to the{" "}
                  <Link to="/terms" target="_blank" rel="noopener noreferrer">
                    Terms and Conditions
                  </Link>
                  .
                </label>
              </div>

              {error && (
                <div className="business-error" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="business-save-button"
                disabled={saving || !details.termsAccepted || !options}
              >
                {saving ? "Saving..." : "Save Business Details"}
              </button>
            </section>
          </form>
        )}
      </motion.main>
    </>
  );
}

export default BusinessSetupPage;
