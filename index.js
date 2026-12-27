import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/match", async (req, res) => {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OPENROUTER_API_KEY is not set in Render environment variables." });
  }

  const { campus, budget, room, priorities, hostels = [] } = req.body;
  const prompt = `You are the DUKESHOSTELHUB Smart Hostel Matcher for Ghana.
Student Campus: ${campus}
Max Budget (GHS/year): ${budget}
Room Preference: ${room}
Priorities: ${priorities || "None specified"}

Available Hostels JSON:
${JSON.stringify(hostels, null, 2)}

Recommend the top 3 best-matching hostels from the list above with a short reason for each.`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.RENDER_EXTERNAL_URL || "https://dukeshostelhub.onrender.com",
        "X-Title": "DUKESHOSTELHUB"
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4
      })
    });

    const data = await response.json();
    const recommendation = data?.choices?.[0]?.message?.content || "No recommendation generated.";
    res.json({ recommendation });
  } catch (err) {
    console.error("OpenRouter error:", err);
    res.status(500).json({ error: "Failed to contact OpenRouter." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`DUKESHOSTELHUB running on port ${PORT}`);
});
