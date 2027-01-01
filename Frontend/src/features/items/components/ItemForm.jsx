// Imports
import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { FiImage, FiUpload, FiPlus, FiCheck } from "react-icons/fi";
// Components
import CustomDropdown from "../../../shared/components/CustomDropdown";
// Styles
import "../styles/ItemForm.css";
// Item Type Options
const itemTypes = [
  { value: "product", label: "Product" },
  { value: "service", label: "Service" },
];
// Item Form
function ItemForm({
  show,
  item,
  options,
  currency = "",
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(item);
  const requiresCurrencyReview = isEditing && !item.currency;
  const initialUnit = item?.unit || options.defaultUnit;
  const isCustomUnit = !options.units.some(
    (unit) => unit.code === initialUnit,
  );
  // Form Information
  const [form, setForm] = useState({
    name: item?.name || "",
    description: item?.description || "",
    itemType: item?.itemType ?? "product",
    rate: item?.rate ?? "",
    unit: isCustomUnit ? "custom" : initialUnit,
    customUnit: isCustomUnit ? initialUnit : "",
    taxRate: item?.taxRate ?? options.defaultTaxRate,
    hsnSacCode: item?.hsnSacCode || "",
    currency: isEditing ? item.currency || "" : currency,
  });
  // Currency Confirmation
  const [confirmedCurrency, setConfirmedCurrency] = useState(false);
  // Image and Error States
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [formError, setFormError] = useState("");
  // Currency Options
  const currencyOptions = (options.currencies || []).map(
    (item) => ({
      value: item.code,
      label: `${item.code} - ${item.name}`,
    }),
  );
  // Unit Options
  const unitOptions = options.units.map((unit) => ({
    value: unit.code,
    label: unit.name,
  }));
  if (!unitOptions.some((unit) => unit.value === "custom")) {
    unitOptions.push({
      value: "custom",
      label: "Custom Unit",
    });
  }
  // Image Preview
  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }
    const imageUrl = URL.createObjectURL(image);
    setPreview(imageUrl);
    return () => URL.revokeObjectURL(imageUrl);
  }, [image]);
  const imagePreview = preview || item?.imageUrl;
  // Update Form Field
  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
    setFormError("");
  }
  // Manage Form Inputs
  function handleChange(event) {
    const { name, value } = event.target;
    updateField(name, value);
  }
  // Review Existing Item Currency
  function handleCurrencyChange(value) {
    updateField("currency", value);
    setConfirmedCurrency(false);
  }
  // Validate Selected Image
  function handleImageChange(event) {
    const file = event.target.files?.[0];
    setFormError("");
    if (!file) return;
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
    if (!allowedTypes.includes(file.type)) {
      setFormError("Only JPG, PNG and WEBP images are allowed");
      setImage(null);
      event.target.value = "";
      return;
    }
    if (file.size > options.maxImageSize) {
      setFormError("Image size must not exceed the allowed limit");
      setImage(null);
      event.target.value = "";
      return;
    }
    setImage(file);
  }
  // Submit Item Form
  function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setFormError("");
    const unit =
      form.unit === "custom"
        ? form.customUnit.trim()
        : form.unit;
    const rate = Number(form.rate);
    // Validate Item Information
    if (!form.name.trim()) {
      setFormError("Item name is required");
      return;
    }
    if (
      String(form.rate).trim() === "" ||
      !Number.isFinite(rate) ||
      rate < 0
    ) {
      setFormError("Please enter a valid item rate");
      return;
    }
    if (!unit) {
      setFormError("Please enter a custom unit");
      return;
    }
    // Validate Original Currency
    const validCurrency = currencyOptions.some(
      (option) => option.value === form.currency,
    );
    if (!validCurrency) {
      setFormError("Please select a valid item currency");
      return;
    }
    if (requiresCurrencyReview && !confirmedCurrency) {
      setFormError("Please confirm the original item currency");
      return;
    }
    if (!isEditing && form.currency !== currency) {
      setFormError(
        "Business currency has changed. Close the form and try again.",
      );
      return;
    }
    // Prepare Item Request
    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("description", form.description.trim());
    formData.append("itemType", form.itemType);
    formData.append("rate", form.rate);
    formData.append("currency", form.currency);
    formData.append("unit", unit);
    formData.append("taxRate", form.taxRate);
    formData.append("hsnSacCode", form.hsnSacCode.trim());
    // Confirm Legacy Currency
    if (requiresCurrencyReview) {
      formData.append("confirmCurrency", "true");
    }
    if (image) {
      formData.append("image", image);
    }
    onSubmit(formData);
  }
  // Frontend UI
  return (
    <>
      <Modal
        show={show}
        onHide={onClose}
        animation={false}
        className="item-form-modal"
        scrollable
        backdrop={saving ? "static" : true}
        keyboard={!saving}
      >
        <div className="item-form-handle" />
        <Modal.Header closeButton={!saving}>
          <Modal.Title>
            {isEditing ? "Update Item" : "Add New Item"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <form onSubmit={handleSubmit}>
            {/* Product Image */}
            <div className="item-form-image">
              <label htmlFor="itemImage" className="item-image-upload">
                {imagePreview ? (
                  <img src={imagePreview} alt="Product preview" />
                ) : (
                  <FiImage size={36} aria-hidden="true" />
                )}
                <span>
                  <FiUpload size={16} aria-hidden="true" />
                  {imagePreview
                    ? "Change Product Image"
                    : "Upload Product Image"}
                </span>
                <small>
                  JPG, PNG or WEBP. Maximum{" "}
                  {options.maxImageSize / (1024 * 1024)} MB.
                </small>
              </label>
              <input
                type="file"
                id="itemImage"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                disabled={saving}
                hidden
              />
            </div>
            {/* Item Type */}
            <div className="item-form-group">
              <CustomDropdown
                id="itemType"
                label="Item Type *"
                value={form.itemType}
                options={itemTypes}
                disabled={saving}
                onChange={(value) => updateField("itemType", value)}
              />
            </div>
            {/* Item Name */}
            <div className="item-form-group">
              <label htmlFor="itemName">Item Name *</label>
              <input
                type="text"
                id="itemName"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter item name"
                maxLength={150}
                disabled={saving}
                required
              />
            </div>
            {/* Description */}
            <div className="item-form-group">
              <label htmlFor="itemDescription">Description</label>
              <textarea
                id="itemDescription"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter item description"
                rows={3}
                maxLength={500}
                disabled={saving}
              />
            </div>
            {/* Original Item Currency */}
            {requiresCurrencyReview ? (
              <div className="item-currency-review">
                <h3>Review item currency</h3>
                <p>
                  This item does not have a saved currency. Select the
                  original currency of its existing price.
                </p>
                <div className="item-form-group">
                  <CustomDropdown
                    id="itemCurrency"
                    label="Original Currency *"
                    value={form.currency}
                    options={currencyOptions}
                    placeholder="Select original currency"
                    disabled={saving}
                    onChange={handleCurrencyChange}
                  />
                </div>
                <label className="item-currency-confirmation">
                  <input
                    type="checkbox"
                    checked={confirmedCurrency}
                    onChange={(event) => {
                      setConfirmedCurrency(event.target.checked);
                      setFormError("");
                    }}
                    disabled={saving || !form.currency}
                  />
                  <span>
                    I confirm that the existing item price belongs to
                    the selected currency.
                  </span>
                </label>
              </div>
            ) : (
              <div className="item-form-group">
                <label htmlFor="itemCurrency">Item Currency</label>
                <input
                  id="itemCurrency"
                  value={form.currency}
                  readOnly
                />
              </div>
            )}
            {/* Rate and Unit */}
            <div className="item-form-grid">
              <div className="item-form-group">
                <label htmlFor="itemRate">
                  Rate{form.currency ? ` (${form.currency})` : ""} *
                </label>
                <input
                  type="number"
                  id="itemRate"
                  name="rate"
                  value={form.rate}
                  onChange={handleChange}
                  placeholder="0.00"
                  min="0"
                  step="any"
                  disabled={
                    saving ||
                    (requiresCurrencyReview && !confirmedCurrency)
                  }
                  required
                />
              </div>
              <div className="item-form-group">
                <CustomDropdown
                  id="itemUnit"
                  label="Unit"
                  value={form.unit}
                  options={unitOptions}
                  disabled={saving}
                  onChange={(value) => updateField("unit", value)}
                />
              </div>
            </div>
            {/* Custom Unit */}
            {form.unit === "custom" && (
              <div className="item-form-group">
                <label htmlFor="customUnit">Custom Unit *</label>
                <input
                  type="text"
                  id="customUnit"
                  name="customUnit"
                  value={form.customUnit}
                  onChange={handleChange}
                  placeholder="Enter custom unit"
                  maxLength={30}
                  disabled={saving}
                  required
                />
              </div>
            )}
            {/* Tax and HSN/SAC Code */}
            <div className="item-form-grid">
              <div className="item-form-group">
                <label htmlFor="itemTax">Tax Rate (%)</label>
                <input
                  type="number"
                  id="itemTax"
                  name="taxRate"
                  value={form.taxRate}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  max="100"
                  step="any"
                  disabled={saving}
                />
              </div>
              <div className="item-form-group">
                <label htmlFor="itemHsn">HSN / SAC Code</label>
                <input
                  type="text"
                  id="itemHsn"
                  name="hsnSacCode"
                  value={form.hsnSacCode}
                  onChange={handleChange}
                  placeholder="Enter code"
                  maxLength={20}
                  disabled={saving}
                />
              </div>
            </div>
            {/* Error Message */}
            {(formError || error) && (
              <div className="item-form-error" role="alert">
                {formError || error}
              </div>
            )}
            {/* Submit Button */}
            <button
              type="submit"
              className="item-form-submit"
              disabled={
                saving ||
                !form.currency ||
                (requiresCurrencyReview && !confirmedCurrency)
              }
            >
              {isEditing ? (
                <FiCheck size={19} aria-hidden="true" />
              ) : (
                <FiPlus size={19} aria-hidden="true" />
              )}
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Item"}
            </button>
          </form>
        </Modal.Body>
      </Modal>
    </>
  );
}
export default ItemForm;