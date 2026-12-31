// This file will handle Step 3 — Address and Tax validation.

const {
	getCountry,
} = require("../constants/countries");
const {
	getTaxOptions,
	getTaxIdType,
	isValidTaxIdType,
	DEFAULT_TAX_MODE,
	DEFAULT_TAX_PRICING,
	DEFAULT_TAX_REGISTRATION_STATUS,
} = require("../constants/taxOptions");
const {
	validateTextFields,
	getFieldValue,
	validationResult,
} = require("./businessValidation");

// Address and Tax Fields
const addressTaxFields = {
	address: 250,
	addressLine2: 250,
	city: 100,
	state: 100,
	postalCode: 20,
	taxIdType: 30,
	taxType: 30,
	taxLabel: 50,
	taxNumber: 64,
	taxRegistrationStatus: 30,
	defaultTaxMode: 20,
	defaultTaxPricing: 20,
};

// Tax Fields
const taxFields = [
	"taxIdType",
	"taxType",
	"taxLabel",
	"taxNumber",
	"taxRegistrationStatus",
	"defaultTaxMode",
	"defaultTaxPricing",
];

// Postal Code Patterns
const postalCodePatterns = {
	IN: /^[1-9][0-9]{5}$/,
	US: /^[0-9]{5}(-[0-9]{4})?$/,
	GB: /^(GIR0AA|[A-Z]{1,2}[0-9][0-9A-Z]?[0-9][A-Z]{2})$/,
	CA: /^[A-Z][0-9][A-Z][0-9][A-Z][0-9]$/,
	AU: /^[0-9]{4}$/,
	DE: /^[0-9]{5}$/,
	FR: /^[0-9]{5}$/,
};

// Tax Identification Patterns
const taxIdPatterns = {
	gstin: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
	pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
	trn: /^[0-9]{15}$/,
	ein: /^[0-9]{2}-?[0-9]{7}$/,
	abn: /^[0-9]{11}$/,
	bn: /^[0-9]{9}$/,
	"gst-hst": /^[0-9]{9}RT[0-9]{4}$/,
};

// VAT Number Patterns
const vatPatterns = {
	GB: /^(?:(?:GB|XI)?[0-9]{9}(?:[0-9]{3})?|(?:GB)?(?:GD|HA)[0-9]{3})$/,
	DE: /^(?:DE)?[0-9]{9}$/,
	FR: /^(?:FR)?[0-9A-HJ-NP-Z]{2}[0-9]{9}$/,
};

// Validate Postal Code
function validatePostalCode(postalCode, countryCode) {
	const country = getCountry(countryCode);

	if (!country) {
		return {
			status: false,
			message: "Invalid country",
		};
	}

	if (typeof postalCode !== "string") {
		return {
			status: false,
			message: "Invalid postal code",
		};
	}

	let value = postalCode.trim().toUpperCase();

	if (!value) {
		return {
			status: true,
			postalCode: "",
			formatChecked: false,
		};
	}

	if (value.length > 20) {
		return {
			status: false,
			message: "Postal code is too long",
		};
	}

	// Normalize Postal Code
	if (["GB", "CA"].includes(country.code)) {
		value = value.replace(/ /g, "");
	}

	const pattern = postalCodePatterns[country.code];

	if (pattern && !pattern.test(value)) {
		return {
			status: false,
			message: "Invalid postal code for the selected country",
		};
	}

	// Generic Validation for Other Countries
	if (
		!pattern &&
		!/^[\p{L}\p{N}][\p{L}\p{N} -]*$/u.test(value)
	) {
		return {
			status: false,
			message: "Invalid postal code",
		};
	}

	// Format UK and Canadian Postal Codes
	if (["GB", "CA"].includes(country.code)) {
		value = `${value.slice(0, -3)} ${value.slice(-3)}`;
	}

	return {
		status: true,
		postalCode: value,
		formatChecked: Boolean(pattern),
	};
}

// Validate VAT Number
function validateVatNumber(taxNumber, countryCode) {
	const pattern = vatPatterns[countryCode];

	if (!pattern) {
		return {
			status: false,
			message: "VAT format validation is unavailable for this country",
		};
	}

	if (!pattern.test(taxNumber)) {
		return {
			status: false,
			message: "Invalid VAT registration number",
		};
	}

	return {
		status: true,
		taxNumber,
		formatChecked: true,
	};
}

// Validate Tax Identification Number
function validateTaxNumber(taxNumber, taxIdType, countryCode) {
	if (typeof taxNumber !== "string") {
		return {
			status: false,
			message: "Invalid tax number",
		};
	}

	const value = taxNumber.trim();

	if (value.length > 64) {
		return {
			status: false,
			message: "Tax number is too long",
		};
	}

	if (!value) {
		return {
			status: true,
			taxNumber: "",
			formatChecked: false,
		};
	}

	const identifier = getTaxIdType(taxIdType);

	if (
		!identifier ||
		!isValidTaxIdType(countryCode, taxIdType)
	) {
		return {
			status: false,
			message: "Invalid tax identification type for this country",
		};
	}

	const normalized = value.toUpperCase().replace(/ /g, "");

	// Validate VAT Number
	if (identifier.key === "vat") {
		return validateVatNumber(
			normalized,
			countryCode,
		);
	}

	// Validate Known Tax Number Formats
	const pattern = taxIdPatterns[identifier.key];

	if (pattern) {
		if (!pattern.test(normalized)) {
			return {
				status: false,
				message: `Invalid ${identifier.name} format`,
			};
		}

		return {
			status: true,
			taxNumber: normalized,
			formatChecked: true,
		};
	}

	// Validate General and Custom Tax Numbers
	if (!/^[\p{L}\p{N}][\p{L}\p{N} ./_-]*$/u.test(value)) {
		return {
			status: false,
			message: "Invalid tax identification number",
		};
	}

	return {
		status: true,
		taxNumber: value,
		formatChecked: false,
	};
}

// Validate Business Address and Tax Information
function validateAddressTax(body, existing = {}) {
	const {
		data,
		errors
	} = validateTextFields(
		body,
		addressTaxFields,
	);

	// Validate Business Country
	const country = getCountry(existing.countryCode);

	if (!country) {
		errors.countryCode = "Please select a valid business country";

		return validationResult(data, errors);
	}

	const configuration = getTaxOptions(country.code);

	// Validate Postal Code
	if (Object.hasOwn(data, "postalCode")) {
		const postalValidation = validatePostalCode(
			data.postalCode,
			country.code,
		);

		if (!postalValidation.status) {
			errors.postalCode = postalValidation.message;
		} else {
			data.postalCode = postalValidation.postalCode;
		}
	}

	// Preserve Tax Information During Address-Only Updates
	const hasTaxChanges = taxFields.some(
		(field) => Object.hasOwn(data, field),
	);

	if (!hasTaxChanges) {
		return validationResult(data, errors);
	}

	// Normalize Tax Preferences
	for (const field of [
			"taxIdType",
			"taxType",
			"taxRegistrationStatus",
			"defaultTaxMode",
			"defaultTaxPricing",
		]) {
		if (Object.hasOwn(data, field)) {
			data[field] = data[field].toLowerCase();
		}
	}

	// Validate Tax Identification Type
	const taxIdType = getFieldValue(
		data,
		existing,
		"taxIdType",
	);

	if (
		taxIdType &&
		!isValidTaxIdType(country.code, taxIdType)
	) {
		errors.taxIdType ||= "Invalid tax identification type";
	}

	// Validate Optional Tax Number
	const taxNumber = getFieldValue(
		data,
		existing,
		"taxNumber",
	);

	const taxValidation = validateTaxNumber(
		taxNumber,
		taxIdType,
		country.code,
	);

	if (!taxValidation.status) {
		errors.taxNumber ||= taxValidation.message;
	} else if (
		Object.hasOwn(data, "taxNumber") ||
		Object.hasOwn(data, "taxIdType")
	) {
		data.taxNumber = taxValidation.taxNumber;
	}

	// Configure Tax Identification Label
	const identifier = getTaxIdType(taxIdType);

	if (identifier?.key === "custom") {
		const taxLabel = getFieldValue(
			data,
			existing,
			"taxLabel",
		);

		if (taxNumber && !taxLabel) {
			errors.taxLabel ||= "Please enter a custom tax ID label";
		}
	} else if (identifier) {
		if (
			Object.hasOwn(data, "taxIdType") ||
			Object.hasOwn(data, "taxNumber") ||
			Object.hasOwn(data, "taxLabel")
		) {
			data.taxLabel = identifier.name;
		}
	} else if (
		Object.hasOwn(data, "taxIdType") &&
		!taxNumber
	) {
		data.taxLabel = "";
	}

	// Validate Tax Type
	const taxType = getFieldValue(
		data,
		existing,
		"taxType",
	);

	if (
		taxType &&
		!configuration.taxTypes.some(
			(item) => item.key === taxType,
		)
	) {
		errors.taxType ||= "Invalid tax type for the selected country";
	}

	// Validate Registration Status
	const registrationStatus = getFieldValue(
		data,
		existing,
		"taxRegistrationStatus",
	) || DEFAULT_TAX_REGISTRATION_STATUS;

	if (
		!configuration.taxRegistrationStatuses.some(
			(item) => item.key === registrationStatus,
		)
	) {
		errors.taxRegistrationStatus ||= "Invalid tax registration status";
	}

	// Validate Tax Mode
	const taxMode = getFieldValue(
		data,
		existing,
		"defaultTaxMode",
	) || DEFAULT_TAX_MODE;

	if (
		!configuration.taxModes.some(
			(item) => item.key === taxMode,
		)
	) {
		errors.defaultTaxMode ||= "Unsupported tax calculation mode";
	}

	// Validate Existing GST Calculation Modes
	if (
		country.code === "IN" && ["cgst-sgst", "igst"].includes(taxMode)
	) {
		if (registrationStatus !== "registered") {
			errors.taxRegistrationStatus =
				"Select GST registered status before enabling GST";
		}

		if (
			taxIdType !== "gstin" ||
			!taxNumber ||
			!taxValidation.status
		) {
			errors.taxNumber =
				"A correctly formatted GSTIN is required for this GST mode";
		}

		if (taxType !== "gst") {
			errors.taxType = "Select GST before enabling GST calculation";
		}
	}

	// Validate Tax Pricing
	const taxPricing = getFieldValue(
		data,
		existing,
		"defaultTaxPricing",
	) || DEFAULT_TAX_PRICING;

	if (
		!configuration.taxPricingOptions.some(
			(item) => item.key === taxPricing,
		)
	) {
		errors.defaultTaxPricing ||= "Invalid tax pricing option";
	}

	return validationResult(data, errors);
}

module.exports = {
	validatePostalCode,
	validateVatNumber,
	validateTaxNumber,
	validateAddressTax,
};