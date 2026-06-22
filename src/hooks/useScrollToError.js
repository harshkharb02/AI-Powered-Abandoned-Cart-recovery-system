import { useEffect } from "react";

/**
 * Custom hook to automatically scroll to the first error field when validation fails
 * @param {Object} errors - Object containing validation errors
 * @param {Array<string>} specialFields - Array of field names that use data-field attribute instead of name
 */
export const useScrollToError = (errors, specialFields = []) => {
  useEffect(() => {
    if (!errors || Object.keys(errors).length === 0) return;

    const firstErrorField = Object.keys(errors)[0];
    let errorElement = document.querySelector(`[name="${firstErrorField}"]`);

    // Special handling for non-input fields (like card selections)
    if (!errorElement && specialFields.includes(firstErrorField)) {
      errorElement = document.querySelector(
        `[data-field="${firstErrorField}"]`
      );
    }

    if (errorElement) {
      errorElement.scrollIntoView({ behavior: "smooth", block: "center" });
      // Only focus if the element is focusable
      if (errorElement.focus && typeof errorElement.focus === "function") {
        errorElement.focus();
      }
    }
  }, [errors, specialFields]);
};
