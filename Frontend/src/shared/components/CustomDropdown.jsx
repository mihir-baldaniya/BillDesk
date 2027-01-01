// Imports
import { useId } from "react";
import { Dropdown } from "react-bootstrap";
import { FiCheck, FiChevronDown } from "react-icons/fi";

// Styles
import "../styles/CustomDropdown.css";

function CustomDropdown({
  id,
  label,
  options = [],
  value = "",
  placeholder = "Select an option",
  disabled = false,
  error = "",
  onChange,
}) {
  // Dropdown Identification
  const generatedId = useId();
  const dropdownId = id || generatedId;

  // Selected Option
  const selectedOption = options.find(
    (option) => option.value === value,
  );

  // Handle Option Selection
  function handleSelect(eventKey) {
    const option = options[Number(eventKey)];

    if (!option || option.disabled || disabled) {
      return;
    }

    onChange?.(option.value);
  }

  // Frontend UI
  return (
    <>
      <div className="bq-dropdown-field">
        {/* Dropdown Label */}
        {label && (
          <label
            htmlFor={dropdownId}
            className="bq-dropdown-label"
          >
            {label}
          </label>
        )}

        {/* Custom Dropdown */}
        <Dropdown
          className="bq-dropdown"
          onSelect={handleSelect}
        >
          <Dropdown.Toggle
            id={dropdownId}
            type="button"
            disabled={disabled}
            variant="light"
            aria-haspopup="menu"
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? `${dropdownId}-error` : undefined
            }
            className={`bq-dropdown-toggle ${
              error ? "invalid" : ""
            }`}
          >
            <span
              className={
                selectedOption
                  ? "bq-dropdown-value"
                  : "bq-dropdown-placeholder"
              }
            >
              {selectedOption?.label || placeholder}
            </span>

            <FiChevronDown
              className="bq-dropdown-chevron"
              aria-hidden="true"
            />
          </Dropdown.Toggle>

          {/* Dropdown Options */}
          <Dropdown.Menu
            className="bq-dropdown-menu"
            role="menu"
            aria-labelledby={dropdownId}
          >
            {options.map((option, index) => {
              const selected = option.value === value;

              return (
                <Dropdown.Item
                  key={option.value}
                  as="button"
                  type="button"
                  eventKey={String(index)}
                  active={selected}
                  disabled={option.disabled}
                  role="menuitemradio"
                  aria-checked={selected}
                  className="bq-dropdown-option"
                >
                  <span>{option.label}</span>

                  {selected && (
                    <FiCheck
                      className="bq-dropdown-check"
                      aria-hidden="true"
                    />
                  )}
                </Dropdown.Item>
              );
            })}

            {/* Empty Options */}
            {options.length === 0 && (
              <div className="bq-dropdown-empty">
                No options available
              </div>
            )}
          </Dropdown.Menu>
        </Dropdown>

        {/* Validation Error */}
        {error && (
          <small
            id={`${dropdownId}-error`}
            className="bq-dropdown-error"
            role="alert"
          >
            {error}
          </small>
        )}
      </div>
    </>
  );
}

export default CustomDropdown;