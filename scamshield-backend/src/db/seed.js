import mongoose from "mongoose";
import connectDB from "./index.js";
import { Category } from "../models/category.model.js";
import { User } from "../models/user.model.js";
import { AwarenessArticle } from "../models/awarenessArticle.model.js";
import { CATEGORIES } from "../constants.js";

await connectDB();

for (const name of CATEGORIES) {
    await Category.updateOne({ name }, { name }, { upsert: true });
}

const TIPS = {
    Phishing: "Check the web address letter by letter. Type your bank’s address yourself instead of tapping a link.",
    "Fake call": "A bank will not ask for your OTP or PIN. Hang up and call the number on your card.",
    "Online shopping": "Prefer cash on delivery with new sellers, and be wary of prices far below the market.",
    Investment: "Guaranteed or very fast returns are a warning sign. Verify the company before sending money.",
    Impersonation: "Confirm money requests from “friends” by calling them on a number you already know.",
};

for (const [name, body] of Object.entries(TIPS)) {
    const category = await Category.findOne({ name });
    await AwarenessArticle.updateOne(
        { category: category._id },
        { category: category._id, title: name, body },
        { upsert: true }
    );
}

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD && !(await User.findOne({ email: ADMIN_EMAIL.toLowerCase() }))) {
    await User.create({ name: "Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" });
}

console.log("Seeding done");
await mongoose.disconnect();
