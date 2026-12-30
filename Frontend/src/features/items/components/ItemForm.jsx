import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { FiImage, FiUpload, FiPlus, FiCheck } from "react-icons/fi";
import "../styles/ItemForm.css";

function ItemForm({
  show,
  item,
  options,
  currency = "INR",
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(item);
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
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [formError, setFormError] = useState("");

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

  // Manage Form Inputs
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  }

  // Validate Selected Image
  function handleImageChange(event) {
    const file = event.target.files[0];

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
      setFormError("Image size must not exceed 1 MB");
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

    if (!form.name.trim()) {
      setFormError("Item name is required");
      return;
    }

    if (!unit) {
      setFormError("Please enter a custom unit");
      return;
    }

    const formData = new FormData();

    formData.append("name", form.name.trim());
    formData.append("description", form.description.trim());
    formData.append("itemType", form.itemType);
    formData.append("rate", form.rate);
    formData.append("unit", unit);
    formData.append("taxRate", form.taxRate);
    formData.append("hsnSacCode", form.hsnSacCode.trim());

    if (image) {
      formData.append("image", image);
    }

    onSubmit(formData);
  }

  return (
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
                <FiImage size={36} />
              )}

              <span>
                <FiUpload size={16} />
                {imagePreview
                  ? "Change Product Image"
                  : "Upload Product Image"}
              </span>

              <small>JPG, PNG or WEBP. Maximum 1 MB.</small>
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
            <label htmlFor="itemType">Item Type *</label>

            <select
              id="itemType"
              name="itemType"
              value={form.itemType}
              onChange={handleChange}
              disabled={saving}
            >
              <option value="product">Product</option>
              <option value="service">Service</option>
            </select>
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

          {/* Rate and Unit */}
          <div className="item-form-grid">
            <div className="item-form-group">
              <label htmlFor="itemRate">Rate ({currency}) *</label>

              <input
                type="number"
                id="itemRate"
                name="rate"
                value={form.rate}
                onChange={handleChange}
                placeholder="0.00"
                min="0"
                step="any"
                disabled={saving}
                required
              />
            </div>

            <div className="item-form-group">
              <label htmlFor="itemUnit">Unit</label>

              <select
                id="itemUnit"
                name="unit"
                value={form.unit}
                onChange={handleChange}
                disabled={saving}
              >
                {options.units.map((unit) => (
                  <option key={unit.code} value={unit.code}>
                    {unit.name}
                  </option>
                ))}

                {!options.units.some((unit) => unit.code === "custom") && (
                  <option value="custom">Custom Unit</option>
                )}
              </select>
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
            disabled={saving}
          >
            {isEditing ? <FiCheck size={19} /> : <FiPlus size={19} />}

            {saving
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Add Item"}
          </button>
        </form>
      </Modal.Body>
    </Modal>
  );
}

export default ItemForm;