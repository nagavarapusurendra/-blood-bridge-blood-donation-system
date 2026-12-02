
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const donorRoutes = require("./routes/donorRoutes");
const requestRoutes = require("./routes/requestRoutes");
dotenv.config();
const app = express();
// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/requests", requestRoutes);

// Root test route
app.get("/", (req, res) => {
  res.status(200).send("Blood Bridge API is running!");
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
    method: req.method,
    path: req.originalUrl,
  });
});

// Start server
const startServer = async () => {
  try {
    await connectDB();
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log("==================================");
      console.log("Blood Bridge backend started!");
      console.log(`Server running on port ${PORT}`);
      console.log("Authentication routes: /api/auth");
      console.log("Donor routes: /api/donors");
      console.log("Request routes: /api/requests");
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();

