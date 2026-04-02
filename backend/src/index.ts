import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth";
import workItemRoutes from "./routes/workItems";
import dependencyRoutes from "./routes/dependencies";
import userRoutes from "./routes/users";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/work-items", workItemRoutes);
app.use("/api/dependencies", dependencyRoutes);
app.use("/api/users", userRoutes);

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});

export default app;
