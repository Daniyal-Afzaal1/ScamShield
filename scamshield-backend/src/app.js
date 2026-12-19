import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRouter from "./routes/auth.routes.js";
import reportRouter from "./routes/report.routes.js";
import entityRouter from "./routes/entity.routes.js";
import statsRouter from "./routes/stats.routes.js";
import awarenessRouter from "./routes/awareness.routes.js";
import adminRouter from "./routes/admin.routes.js";
import chatRouter from "./routes/chat.routes.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json({ limit: "16kb" }));

app.use("/api/auth", authRouter);
app.use("/api/reports", reportRouter);
app.use("/api/entities", entityRouter);
app.use("/api/stats", statsRouter);
app.use("/api/awareness", awarenessRouter);
app.use("/api/admin", adminRouter);
app.use("/api/chat", chatRouter);

// these two must stay after all routes
app.use(notFound);
app.use(errorHandler);

export { app };
