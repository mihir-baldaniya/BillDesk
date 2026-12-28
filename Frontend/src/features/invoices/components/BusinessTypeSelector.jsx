// Imports
import {
  FiShoppingCart,
  FiMonitor,
  FiCoffee,
  FiUser,
  FiPackage,
  FiTool,
  FiHome,
  FiShoppingBag,
  FiSmartphone,
  FiTruck,
  FiScissors,
  FiBriefcase,
  FiCheck,
} from "react-icons/fi";

import "../styles/BusinessTypeSelector.css";

// Business Category Icons
const businessIcons = {
  grocery: FiShoppingCart,
  "it-software": FiMonitor,
  restaurant: FiCoffee,
  freelancer: FiUser,
  wholesale: FiPackage,
  manufacturing: FiTool,
  construction: FiHome,
  clothing: FiShoppingBag,
  electronics: FiSmartphone,
  transport: FiTruck,
  "professional-services": FiScissors,
  other: FiBriefcase,
};

// Business Type Selector
function BusinessTypeSelector({
  businessTypes = [],
  selectedBusinessType,
  onSelect,
}) {
  return (
    <fieldset className="invoice-business-selector">
      <legend className="invoice-setup-heading">
        What's your business type?
      </legend>

      <p className="invoice-setup-description">
        Personalize your invoicing experience.
      </p>

      {/* Business Category Cards */}
      <div className="invoice-business-grid">
        {businessTypes.map((business) => {
          const Icon = businessIcons[business.key] ?? FiBriefcase;
          const selected = selectedBusinessType === business.key;

          return (
            <label
              key={business.key}
              className={`invoice-business-card ${selected ? "selected" : ""}`}
            >
              {/* Business Selection */}
              <input
                type="radio"
                name="businessType"
                value={business.key}
                checked={selected}
                onChange={() => onSelect(business.key)}
                className="invoice-business-radio"
              />

              {/* Selection Indicator */}
              {selected ? (
                <span className="invoice-business-check">
                  <FiCheck size={12} />
                </span>
              ) : null}

              {/* Business Icon */}
              <div className="invoice-business-icon">
                <Icon size={26} aria-hidden="true" />
              </div>

              {/* Business Name */}
              <span className="invoice-business-name">
                {business.name}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default BusinessTypeSelector;