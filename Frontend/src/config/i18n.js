// Imports
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// Load Available Translation Files
const translationFiles = import.meta.glob("../locales/*.json", {
  eager: true,
  import: "default",
});

// Prepare Translation Resources
const resources = Object.fromEntries(
  Object.entries(translationFiles).map(([path, translations]) => {
    const language = path.split("/").pop().replace(".json", "");

    return [language, { translation: translations }];
  }),
);

// Supported Application Languages
export const supportedAppLanguages = Object.keys(resources);

// Initialize Global Translation
i18n.use(initReactI18next).init({
  resources,
  lng: "en",
  fallbackLng: "en",
  supportedLngs: supportedAppLanguages,
  load: "currentOnly",
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;