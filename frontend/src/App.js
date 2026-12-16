import "./App.css";
import { useState } from "react";
import ReactMarkdown from "react-markdown";

function App() {
  const [step, setStep] = useState("login");

  const [user, setUser] = useState({
    name: "",
    phone: "",
    gender: "",
  });

  const [trip, setTrip] = useState({
    source: "",
    destination: "",
    days: "",
    budget: "",
    preference: "",
    mode: "car",
  });

  const [plan, setPlan] = useState("");
  const [carbon, setCarbon] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const handleLogin = () => {
    if (!user.name || !user.phone || !user.gender) {
      alert("Fill all fields");
      return;
    }
    setStep("form");
  };

  const generatePlan = async () => {
    if (!trip.source || !trip.destination || !trip.days || !trip.budget || !trip.preference || !trip.mode) {
      alert("Fill all trip details");
      return;
    }

    try {
      setLoading(true);

      const carbonRes = await fetch("http://localhost:4200/api/distance-carbon", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(trip),
      });

      const carbonData = await carbonRes.json();
      setCarbon(carbonData);

      const res = await fetch("http://localhost:4200/api/ai-plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(trip),
      });

      const data = await res.json();
      setPlan(data.plan);

      setStep("result");
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const saveTrip = async () => {
    try {
      const res = await fetch("http://localhost:4200/api/save-trip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userName: user.name,
          phone: user.phone,
          gender: user.gender,
          ...trip,
          plan,
          carbon,
        }),
      });

      const data = await res.json();

      if (data.success) {
        alert("Trip saved successfully 🎉");
      } else {
        alert("Save failed");
      }
    } catch (err) {
      console.error(err);
      alert("Save failed");
    }
  };

  const getHistory = async () => {
    try {
      const res = await fetch("http://localhost:4200/api/trips");
      const data = await res.json();

      setHistory(data.trips || []);
      setStep("history");
    } catch (err) {
      console.error(err);
      alert("Could not fetch history");
    }
  };

  return (
    <div className="app">
      <div className="card">
        <img src={require("./logo.png")} alt="logo" className="logo" />

        {step === "login" && (
          <div>
            <h2>Login</h2>

            <input
              placeholder="Name"
              onChange={(e) => setUser({ ...user, name: e.target.value })}
            />

            <input
              placeholder="Phone"
              onChange={(e) => setUser({ ...user, phone: e.target.value })}
            />

            <select onChange={(e) => setUser({ ...user, gender: e.target.value })}>
              <option value="">Select Gender</option>
              <option>Male</option>
              <option>Female</option>
            </select>

            <button onClick={handleLogin}>Continue</button>
          </div>
        )}

        {step === "form" && (
          <div>
            <h2>Plan Your Trip</h2>

            <input
              placeholder="Source / From City"
              onChange={(e) => setTrip({ ...trip, source: e.target.value })}
            />

            <input
              placeholder="Destination / To City"
              onChange={(e) => setTrip({ ...trip, destination: e.target.value })}
            />

            <input
              placeholder="Days"
              type="number"
              onChange={(e) => setTrip({ ...trip, days: e.target.value })}
            />

            <input
              placeholder="Budget"
              type="number"
              onChange={(e) => setTrip({ ...trip, budget: e.target.value })}
            />

            <select onChange={(e) => setTrip({ ...trip, preference: e.target.value })}>
              <option value="">Select Preference</option>
              <option value="adventure">Adventure</option>
              <option value="relaxation">Relaxation</option>
              <option value="culture">Culture</option>
              <option value="budget">Budget</option>
              <option value="food">Food</option>
            </select>

            <select
              value={trip.mode}
              onChange={(e) => setTrip({ ...trip, mode: e.target.value })}
            >
              <option value="car">Car</option>
              <option value="bus">Bus</option>
              <option value="train">Train</option>
              <option value="flight">Flight</option>
            </select>

            <button onClick={generatePlan} disabled={loading}>
              {loading ? "✨ AI is planning..." : "Generate Itinerary"}
            </button>

            <button onClick={getHistory}>📜 View Trip History</button>
          </div>
        )}

        {step === "result" && (
          <div className="result">
            <h2>Your Trip Plan 🎉</h2>

            <div className="timeline">
              {plan
                .split(/(?=Day\s*\d+:)/i)
                .filter((item) => item.trim() !== "")
                .map((dayText, index, arr) => (
                  <div key={index}>
                    <div className="day-card">
                      <h3>🌍 Day {index + 1}</h3>
                      <ReactMarkdown>{dayText.trim()}</ReactMarkdown>
                    </div>

                    {index < arr.length - 1 && <div className="arrow">⬇️</div>}
                  </div>
                ))}
            </div>

            {carbon && (
              <div className="carbon-card">
                <h3>🌱 Distance & Carbon Footprint</h3>
                <p>Route: {carbon.source} → {carbon.destination}</p>
                <p>Mode: {carbon.mode}</p>
                <p>Distance: {carbon.distanceKm} km</p>
                <p>Estimated CO₂: {carbon.estimatedCO2}</p>
                <p>{carbon.suggestion}</p>
              </div>
            )}

            <button onClick={saveTrip}>💾 Save Trip</button>
            <button onClick={getHistory}>📜 View History</button>
            <button onClick={() => setStep("form")}>Plan Another Trip</button>
          </div>
        )}

        {step === "history" && (
          <div className="result">
            <h2>Saved Trip History 📜</h2>

            {history.length === 0 ? (
              <p>No saved trips yet.</p>
            ) : (
              <div className="timeline">
                {history.map((t) => (
                  <div className="day-card" key={t._id}>
                    <h3>{t.source} → {t.destination}</h3>
                    <p>{t.days} days | ₹{t.budget}</p>
                    <p>Preference: {t.preference}</p>
                    <p>Mode: {t.mode}</p>
                    <p>CO₂: {t.carbon?.estimatedCO2 || "N/A"}</p>
                    <p>Saved: {new Date(t.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}

            <button onClick={() => setStep("form")}>Back to Planner</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;