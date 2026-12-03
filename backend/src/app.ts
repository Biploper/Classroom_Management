
import express from "express";
import assignmentsRouter from './routes/assignments.routes.js'
import cors from "cors"
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import path from "node:path";
import accountRoutes  from "./routes/account.routes.js";
import studentRoutes  from "./routes/student.routes.js";
 

// your existing: app.use("/api/assignments", assignmentsRoutes);
const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((s) => s.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true, // required for the httpOnly cookie
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    exposedHeaders: ["X-Total-Count"],
  })
);
app.use(express.json());
app.use(cookieParser())
app.use("/api/assignments", assignmentsRouter)
app.use("/api/auth", authRoutes)
app.use("/api/student", studentRoutes);
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use("/api/account", accountRoutes);
app.get("/", (_req, res) => {
  res.status(200).json({
    message: "Classroom Management API is running",
  });
});





export default app;
