function isEmpty(value) {
    return typeof value !== "string" || value.trim() === "";
}

function isEmailCorrect(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export { isEmpty, isEmailCorrect };
