import connectDB from "./db/index.js";
import { app } from "./app.js";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    const server = app.listen(PORT, () => {
        console.log(`App is listening on PORT ${PORT}`);
    });

    server.on("error", (err) => {
        console.error("Server Error:", err);
        process.exit(1);
    });
});
