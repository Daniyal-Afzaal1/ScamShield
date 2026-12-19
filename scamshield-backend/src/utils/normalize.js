function normalizeValue(type, value) {
    const v = value.trim().toLowerCase();
    if (type === "Phone") return v.replace(/\D/g, "").replace(/^92/, "0");
    if (type === "URL") return v.replace(/^(https?:\/\/)?(www\.)?/, "").replace(/\/$/, "");
    return v;
}

export { normalizeValue };
