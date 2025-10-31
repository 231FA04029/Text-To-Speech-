import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import { MongoClient } from "mongodb"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017"
const DATABASE_NAME = "tts_app"
let db

const client = new MongoClient(MONGODB_URI)

async function connectDB() {
  try {
    await client.connect()
    db = client.db(DATABASE_NAME)

    // Create collections if they don't exist
    const collections = await db.listCollections().toArray()
    const collectionNames = collections.map((c) => c.name)

    if (!collectionNames.includes("users")) {
      await db.createCollection("users")
      await db.collection("users").createIndex({ email: 1 }, { unique: true })
    }

    if (!collectionNames.includes("texts")) {
      await db.createCollection("texts")
    }

    console.log("Database connected successfully!")
  } catch (error) {
    console.error("Database connection failed:", error)
    process.exit(1)
  }
}

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production"

// Middleware to verify JWT
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1]

  if (!token) {
    return res.status(401).json({ error: "No token provided" })
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.userId = decoded.userId
    next()
  } catch (error) {
    return res.status(401).json({ error: "Invalid token" })
  }
}

// Register Route
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, name } = req.body

    if (!email || !password || !name) {
      return res.status(400).json({ error: "All fields are required" })
    }

    const usersCollection = db.collection("users")

    // Check if user already exists
    const existingUser = await usersCollection.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user
    const result = await usersCollection.insertOne({
      email,
      password: hashedPassword,
      name,
      createdAt: new Date(),
    })

    // Generate JWT
    const token = jwt.sign({ userId: result.insertedId }, JWT_SECRET, { expiresIn: "24h" })

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: { id: result.insertedId, email, name },
    })
  } catch (error) {
    console.error("Registration error:", error)
    res.status(500).json({ error: "Registration failed" })
  }
})

// Login Route
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" })
    }

    const usersCollection = db.collection("users")
    const user = await usersCollection.findOne({ email })

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    // Generate JWT
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: "24h" })

    res.json({
      message: "Login successful",
      token,
      user: { id: user._id, email: user.email, name: user.name },
    })
  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ error: "Login failed" })
  }
})

// Save Text-to-Speech History
app.post("/api/texts/save", verifyToken, async (req, res) => {
  try {
    const { text, voiceSettings } = req.body

    if (!text) {
      return res.status(400).json({ error: "Text is required" })
    }

    const textsCollection = db.collection("texts")

    const result = await textsCollection.insertOne({
      userId: req.userId,
      text,
      voiceSettings: voiceSettings || {},
      createdAt: new Date(),
    })

    res.status(201).json({
      message: "Text saved successfully",
      id: result.insertedId,
    })
  } catch (error) {
    console.error("Save text error:", error)
    res.status(500).json({ error: "Failed to save text" })
  }
})

// Get User's Text History
app.get("/api/texts/history", verifyToken, async (req, res) => {
  try {
    const textsCollection = db.collection("texts")
    const { ObjectId } = await import("mongodb")

    const texts = await textsCollection
      .find({ userId: new ObjectId(req.userId) })
      .sort({ createdAt: -1 })
      .toArray()

    res.json(texts)
  } catch (error) {
    console.error("Get history error:", error)
    res.status(500).json({ error: "Failed to fetch history" })
  }
})

// Delete Text Entry
app.delete("/api/texts/:id", verifyToken, async (req, res) => {
  try {
    const { ObjectId } = await import("mongodb")
    const textsCollection = db.collection("texts")

    const result = await textsCollection.deleteOne({
      _id: new ObjectId(req.params.id),
      userId: new ObjectId(req.userId),
    })

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Text not found" })
    }

    res.json({ message: "Text deleted successfully" })
  } catch (error) {
    console.error("Delete error:", error)
    res.status(500).json({ error: "Failed to delete text" })
  }
})

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "Server is running" })
})

// Start Server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
})
