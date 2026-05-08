import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const en = {
  translation: {
    // Generic UI
    loading: "Loading…",
    error: "Something went wrong.",
    submit: "Submit",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    confirm: "Confirm",
    close: "Close",
    search: "Search",
    noData: "No records found.",
    // Form
    form_success: "Record saved successfully.",
    form_error: "Failed to save record.",
    form_required: "This field is required.",
    // Table
    table_delete_confirm: "Are you sure you want to delete this row?",
    table_delete_success: "Row deleted.",
    table_delete_error: "Failed to delete row.",
    // CSV Import
    csv_import: "CSV Import",
    csv_choose_file: "Choose CSV file",
    csv_map_columns: "Map CSV columns to table fields",
    csv_csv_column: "CSV Column",
    csv_table_field: "Table Field",
    csv_import_confirm: "Import",
    csv_importing: "Importing…",
    csv_import_success: "{{count}} rows imported.",
    csv_import_error: "Import failed.",
    csv_ignore: "— ignore —",
    // Auth
    login: "Log in",
    signup: "Sign up",
    logout: "Log out",
    email: "Email",
    password: "Password",
    name: "Name",
    or_continue_with: "Or continue with",
    github: "GitHub",
    google: "Google",
    // Config editor
    config_editor: "Config Editor",
    config_paste: "Paste your JSON config here…",
    config_apply: "Apply Config",
    config_applying: "Applying…",
    config_success: "Config applied! App ID:",
    config_copy_link: "Copy preview link",
    config_copied: "Copied!",
    config_errors: "Config errors:",
    // Language
    language: "Language",
  },
};

const hi = {
  translation: {
    loading: "लोड हो रहा है…",
    error: "कुछ गलत हो गया।",
    submit: "जमा करें",
    save: "सहेजें",
    cancel: "रद्द करें",
    delete: "हटाएं",
    confirm: "पुष्टि करें",
    close: "बंद करें",
    search: "खोज",
    noData: "कोई रिकॉर्ड नहीं मिला।",
    form_success: "रिकॉर्ड सफलतापूर्वक सहेजा गया।",
    form_error: "रिकॉर्ड सहेजने में विफल।",
    form_required: "यह फ़ील्ड आवश्यक है।",
    table_delete_confirm: "क्या आप इस पंक्ति को हटाना चाहते हैं?",
    table_delete_success: "पंक्ति हटाई गई।",
    table_delete_error: "पंक्ति हटाने में विफल।",
    csv_import: "CSV आयात",
    csv_choose_file: "CSV फ़ाइल चुनें",
    csv_map_columns: "CSV कॉलम को तालिका फ़ील्ड से मैप करें",
    csv_csv_column: "CSV कॉलम",
    csv_table_field: "तालिका फ़ील्ड",
    csv_import_confirm: "आयात करें",
    csv_importing: "आयात हो रहा है…",
    csv_import_success: "{{count}} पंक्तियाँ आयात की गईं।",
    csv_import_error: "आयात विफल।",
    csv_ignore: "— अनदेखा करें —",
    login: "लॉग इन",
    signup: "साइन अप",
    logout: "लॉग आउट",
    email: "ईमेल",
    password: "पासवर्ड",
    name: "नाम",
    or_continue_with: "या इसके साथ जारी रखें",
    github: "GitHub",
    google: "Google",
    config_editor: "कॉन्फ़िग संपादक",
    config_paste: "यहाँ अपना JSON कॉन्फ़िग पेस्ट करें…",
    config_apply: "कॉन्फ़िग लागू करें",
    config_applying: "लागू हो रहा है…",
    config_success: "कॉन्फ़िग लागू! ऐप ID:",
    config_copy_link: "पूर्वावलोकन लिंक कॉपी करें",
    config_copied: "कॉपी किया गया!",
    config_errors: "कॉन्फ़िग त्रुटियाँ:",
    language: "भाषा",
  },
};

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: { en, hi },
    lng: "en",
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });
}

export default i18n;
