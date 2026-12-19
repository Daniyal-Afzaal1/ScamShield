import { normalizeValue } from "./normalize.js";
import { entitySummaryStages } from "./entityQuery.js";
import { Report } from "../models/report.model.js";
import { AwarenessArticle } from "../models/awarenessArticle.model.js";

// values in the message that could be a phone number, link, account or seller
const extractCandidates = (message) => {
    const text = message.toLowerCase().trim();
    const found = new Set([text]);

    for (const m of text.match(/\+?\d[\d\s-]{8,}\d/g) || []) {
        found.add(normalizeValue("Phone", m));
    }
    for (const word of text.split(/\s+/)) {
        const w = word.replace(/^[^\w@]+|[^\w/]+$/g, ""); // strip punctuation around the word
        if (w) found.add(normalizeValue("URL", w));
    }
    found.delete("");
    return [...found];
};

// This is the one place to replace if you want a real AI model behind the chat
const getChatReply = async (message) => {
    const lower = message.toLowerCase();

    const [hit] = await Report.aggregate([
        ...entitySummaryStages(),
        { $match: { "entity.normalizedValue": { $in: extractCandidates(message) } } },
        { $sort: { riskScore: -1 } },
        { $limit: 1 },
    ]);
    if (hit) {
        const n = hit.reportCount;
        const basis =
            hit.status === "Verified"
                ? "at least one report was checked and verified by our admins"
                : "these are community reports that have not been verified yet";
        return `${hit.entity.value} has ${n} report${n > 1 ? "s" : ""} (${basis}). Risk: ${hit.riskLevel} (${hit.riskScore}/100).`;
    }

    if (lower.includes("report")) {
        return "Open Report, enter the value, describe what happened, attach evidence and submit.";
    }

    const articles = await AwarenessArticle.find().populate("category", "name");
    const tip = articles.find((a) => lower.includes(a.category.name.toLowerCase()));
    if (tip) return tip.body;

    return "No reports found. That does not mean it is safe.";
};

export { getChatReply, extractCandidates };
