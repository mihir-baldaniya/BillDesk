// Imports
import { useState } from "react";
import Modal from "react-bootstrap/Modal";

import { FiSearch, FiCheck, FiChevronDown } from "react-icons/fi";

// Styles
import "../styles/BusinessSetupSteps.css";

// Searchable Business Selector
function BusinessSelector({
  id,
  label,
  value,
  options = [],
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  error = "",
  disabled = false,
  onChange,
}) {
  // Selector States
  const [show, setShow] = useState(false);
  const [search, setSearch] = useState("");

  // Selected Option
  const selectedOption = options.find((option) => option.value === value);

  // Search Available Options
  const searchText = search.trim().toLowerCase();

  const filteredOptions = options.filter((option) => {
    const text = [option.label, option.value, option.description, option.symbol]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return text.includes(searchText);
  });

  // Open Selector
  function handleOpen() {
    setSearch("");
    setShow(true);
  }

  // Close Selector
  function handleClose() {
    setShow(false);
    setSearch("");
  }

  // Select Option
  function handleSelect(option) {
    onChange(option.value);
    handleClose();
  }

  // Frontend UI
  return (
    <>
      <div className="business-setup-field">
        <label htmlFor={id}>{label}</label>

        {/* Selector Button */}
        <button
          id={id}
          type="button"
          className={`business-selector-button ${error ? "invalid" : ""}`}
          onClick={handleOpen}
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={show}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          {selectedOption?.symbol && (
            <span className="business-selector-symbol">
              {selectedOption.symbol}
            </span>
          )}

          <span
            className={
              selectedOption
                ? "business-selector-value"
                : "business-selector-placeholder"
            }
          >
            {selectedOption?.label || placeholder}
          </span>

          <FiChevronDown aria-hidden="true" />
        </button>

        {/* Field Error */}
        {error && (
          <small id={`${id}-error`} className="business-field-error">
            {error}
          </small>
        )}
      </div>

      {/* Searchable Options Modal */}
      <Modal
        show={show}
        onHide={handleClose}
        centered
        scrollable
        className="business-selector-modal"
        aria-labelledby={`${id}-modal-title`}
      >
        <Modal.Header closeButton>
          <Modal.Title id={`${id}-modal-title`}>
            Select {label.toLowerCase()}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {/* Search Field */}
          <div className="business-selector-search">
            <FiSearch aria-hidden="true" />

            <input
              type="search"
              value={search}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              onChange={(event) => setSearch(event.target.value)}
              autoFocus
              autoComplete="off"
            />
          </div>

          {/* Options List */}
          <div className="business-selector-options">
            {filteredOptions.map((option) => {
              const isSelected = option.value === value;

              return (
                <button
                  key={option.value}
                  type="button"
                  className={`business-selector-option ${
                    isSelected ? "selected" : ""
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(option)}
                  disabled={disabled}
                >
                  {option.symbol && (
                    <span className="business-option-symbol">
                      {option.symbol}
                    </span>
                  )}

                  <div className="business-option-info">
                    <span>{option.label}</span>

                    {option.description && <small>{option.description}</small>}
                  </div>

                  {isSelected && (
                    <FiCheck
                      className="business-option-check"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}

            {/* Empty Search Result */}
            {filteredOptions.length === 0 && (
              <div className="business-selector-empty">No results found</div>
            )}
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default BusinessSelector;
