import { ENTITY_TYPES, CATEGORIES } from "../constants.js";
import { isEmpty } from "./common.validation.js";
import { normalizeValue } from "../utils/normalize.js";

function validateReport({ type, value, category, description }) {
    const errors = {};

    if (!ENTITY_TYPES.includes(type)) errors.type = "Choose a valid type";

    if (isEmpty(value) || value.trim().length > 200) {
        errors.value = "Enter a value (up to 200 characters)";
    } else if (ENTITY_TYPES.includes(type)) {
        const normalized = normalizeValue(type, value);
        if (type === "Phone" && !/^0\d{10}$/.test(normalized)) errors.value = "Enter a valid phone number like 03001234567";
        if (type === "URL" && !normalized.includes(".")) errors.value = "Enter a valid link";
        if (!normalized) errors.value = "Enter a value";
    }

    if (!CATEGORIES.includes(category)) errors.category = "Choose a valid category";

    if (isEmpty(description) || description.trim().length < 15 || description.trim().length > 2000) {
        errors.description = "Describe what happened (15 to 2000 characters)";
    }

    return errors;
}

export { validateReport };
