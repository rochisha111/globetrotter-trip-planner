import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 4200;

app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected ✅"))
  .catch((err) => console.log("MongoDB error:", err));

const tripSchema = new mongoose.Schema({
  userName: String,
  phone: String,
  gender: String,
  source: String,
  destination: String,
  days: String,
  budget: String,
  preference: String,
  mode: String,
  plan: String,
  carbon: Object,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Trip = mongoose.model("Trip", tripSchema);


function calculateCarbon(distance, mode) {
  const emissionFactors = {
    car: 0.12,
    train: 0.04,
    flight: 0.25,
    bus: 0.08,
  };

  const factor = emissionFactors[mode] || 0.12;
  return (Number(distance) * factor).toFixed(2);
}

async function getCoordinates(place) {
  const response = await fetch(
    `https://api.openrouteservice.org/geocode/search?api_key=${process.env.ORS_API_KEY}&text=${encodeURIComponent(place)}`
  );

  const data = await response.json();
  const coords = data.features?.[0]?.geometry?.coordinates;

  if (!coords) throw new Error("Location not found");

  return coords;
}

async function getDistanceKm(source, destination) {
  const sourceCoords = await getCoordinates(source);
  const destinationCoords = await getCoordinates(destination);

  const response = await fetch(
    "https://api.openrouteservice.org/v2/directions/driving-car",
    {
      method: "POST",
      headers: {
        Authorization: process.env.ORS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        coordinates: [sourceCoords, destinationCoords],
      }),
    }
  );

  const data = await response.json();
  const distanceMeters = data.routes?.[0]?.summary?.distance;

  if (!distanceMeters) throw new Error("Distance not found");

  return (distanceMeters / 1000).toFixed(2);
}

app.get("/api/carbon", (req, res) => {
  const { distance = 1000, mode = "car" } = req.query;
  const carbon = calculateCarbon(distance, mode);

  res.json({
    mode,
    distance,
    estimatedCO2: carbon + " kg",
    suggestion: carbon > 100 ? "Consider train or bus 🌱" : "Eco-friendly 👍",
  });
});

app.post("/api/distance-carbon", async (req, res) => {
  try {
    const { source, destination, mode = "car" } = req.body;

    if (!source || !destination) {
      return res.status(400).json({ error: "Source and destination are required" });
    }

    const distanceKm = await getDistanceKm(source, destination);
    const carbon = calculateCarbon(distanceKm, mode);

    res.json({
      source,
      destination,
      mode,
      distanceKm,
      estimatedCO2: carbon + " kg",
      suggestion: carbon > 100 ? "Consider train or bus 🌱" : "Eco-friendly 👍",
    });
  } catch (error) {
    console.error("Distance carbon error:", error.message);
    res.status(500).json({ error: "Failed to calculate distance/carbon" });
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

async function callAI(prompt) {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();

    if (data.error) return { error: data.error.message };

    const text =
      data?.choices?.[0]?.message?.content ||
      data?.choices?.[0]?.text ||
      "No response";

    return { text };
  } catch (err) {
    console.log("AI error:", err);
    return { error: "AI failed" };
  }
}

app.post("/api/ai-plan", async (req, res) => {
  try {
    const { source, destination, days, budget, preference } = req.body;

    const prompt = `
Create a clean and well-formatted travel itinerary.

Source: ${source}
Destination: ${destination}
Duration: ${days} days
Budget: ₹${budget}
Preference: ${preference}

Rules:
- Start with a proper title like "${days}-Day ${preference} Trip from ${source} to ${destination}".
- Do not start with punctuation.
- Make the itinerary strictly day-wise.
- Start every day section exactly like this format:
  Day 1:
  Day 2:
  Day 3:
- Include travel suggestion from source to destination.
- Include places, food suggestions, activities, and timing.
- Include a simple budget breakdown at the end.
- Keep the output readable and structured.
`;

    const data = await callAI(prompt);

    if (data.error) {
      return res.json({ plan: "⚠️ AI busy / error — try again later" });
    }

    res.json({ plan: data.text });
  } catch (error) {
    console.error("Backend crash:", error);
    res.status(500).json({ error: "Backend crash" });
  }
});

app.post("/api/save-trip", async (req, res) => {
  try {
    const trip = new Trip(req.body);
    await trip.save();

    res.json({
      success: true,
      message: "Trip saved successfully ✅",
      trip,
    });
  } catch (error) {
    console.error("Save trip error:", error);
    res.status(500).json({ error: "Failed to save trip" });
  }
});

app.get("/api/trips", async (req, res) => {
  try {
    const trips = await Trip.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      trips,
    });
  } catch (error) {
    console.error("Trip history error:", error);
    res.status(500).json({ error: "Failed to fetch trips" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});