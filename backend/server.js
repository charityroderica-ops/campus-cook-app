require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');
const mysql = require('mysql2');
const bcrypt = require('bcrypt'); // Tambahan: Library hashing
const saltRounds = 10;

const app = express();
app.use(cors());
app.use(express.json());

// --- KONFIGURASI DATABASE MYSQL ---
// Menggunakan Environment Variables (penting untuk Railway)
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'campus_cook',
  port: process.env.DB_PORT || 3306
});

db.connect((err) => {
  if (err) {
    console.error('Gagal koneksi ke MySQL:', err);
  } else {
    console.log('Terhubung ke Database MySQL!');
  }
});

// Sajikan file statis dari folder 'public' (Frontend)
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));


const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Helper for Auto-Retry
async function callAiWithRetry(modelName, prompt, retries = 1, delay = 2000) {
  for (let i = 0; i <= retries; i++) {
    try {
      console.log(`AI Attempt ${i + 1} for model ${modelName}...`);
      // Timeout 10 detik biar nggak nge-hang
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('AI Timeout')), 10000)
      );

      const response = await Promise.race([
        ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: { responseMimeType: "application/json" }
        }),
        timeoutPromise
      ]);
      
      return response.text;
    } catch (error) {
      if (error.status === 429 && i < retries) {
        console.log(`Rate limited. Waiting ${delay / 1000}s before retry...`);
        await new Promise(res => setTimeout(res, delay));
        continue;
      }
      throw error;
    }
  }
}

// --- ENDPOINT: REGISTER (DENGAN BCRYPT) ---
app.post('/api/register', async (req, res) => {
  const { fullName, email, password, allergies } = req.body;

  try {
    // Hash password sebelum disimpan ke database
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    const sql = "INSERT INTO users (full_name, email, password, allergies) VALUES (?, ?, ?, ?)";

    db.query(sql, [fullName, email, hashedPassword, allergies || 'None'], (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ success: false, message: "Email sudah terdaftar!" });
        }
        return res.status(500).json({ success: false, message: "Gagal menyimpan user baru." });
      }
      res.json({ success: true, message: "User berhasil didaftarkan!" });
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error hashing password." });
  }
});

// --- ENDPOINT: LOGIN (DENGAN BCRYPT) ---
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  // Ambil user berdasarkan email saja
  const sql = "SELECT * FROM users WHERE email = ?";

  db.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json({ success: false, message: "DB Error" });
    if (results.length === 0) return res.status(401).json({ success: false, message: "Email atau Password salah!" });

    const user = results[0];

    // Bandingkan password input dengan password hash di DB
    const isMatch = await bcrypt.compare(password, user.password);

    if (isMatch) {
      res.json({
        success: true,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          allergies: user.allergies
        }
      });
    } else {
      res.status(401).json({ success: false, message: "Email atau Password salah!" });
    }
  });
});

// --- ENDPOINT INVENTORY: TAMBAH BAHAN (SIMPAN SEMUA DATA) ---
app.post('/api/inventory/add', (req, res) => {
  const { userId, name, emoji, calories, protein, carbs, fat, shelf } = req.body;
  console.log(`LOG: User ${userId} menambah ${name} ke rak ${shelf}`);
  
  const sql = "INSERT INTO inventory (user_id, name, emoji, calories, protein, carbs, fat, shelf) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
  db.query(sql, [userId, name, emoji, calories || 0, protein || 0, carbs || 0, fat || 0, shelf || 1], (err, result) => {
    if (err) {
      console.error("DB ERROR:", err);
      return res.status(500).json({ error: "Gagal simpan ke database" });
    }
    console.log(`SUCCESS: ${name} tersimpan untuk User ${userId}`);
    res.json({ success: true, message: "Tersimpan di kulkas MySQL!" });
  });
});

// --- 2. INVENTORY: UPDATE NUTRITION (Persistence for AI results) ---
app.put('/api/inventory/update', (req, res) => {
  const { userId, name, emoji, cal, p, c, f } = req.body;
  
  const sql = "UPDATE inventory SET emoji = ?, calories = ?, protein = ?, carbs = ?, fat = ? WHERE user_id = ? AND name = ?";
  db.query(sql, [emoji, cal, p, c, f, userId, name], (err, result) => {
    if (err) {
      console.error("UPDATE ERROR:", err);
      return res.status(500).json({ error: "Gagal update database" });
    }
    res.json({ success: true, message: "Data AI tersimpan permanen!" });
  });
});

// --- 3. INVENTORY: GET ALL ---
app.get('/api/inventory/:userId', (req, res) => {
  const { userId } = req.params;
  const sql = "SELECT * FROM inventory WHERE user_id = ?";
  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error("GET INV ERROR:", err);
      return res.status(500).json({ error: "Gagal ambil data kulkas" });
    }
    res.json(results);
  });
});

// --- 4. INVENTORY: DELETE ITEM ---
app.delete('/api/inventory/delete', (req, res) => {
  const { userId, name } = req.body;
  const sql = "DELETE FROM inventory WHERE user_id = ? AND name = ?";
  db.query(sql, [userId, name], (err, result) => {
    if (err) {
      console.error("DELETE ERROR:", err);
      return res.status(500).json({ error: "Gagal hapus barang" });
    }
    res.json({ success: true, message: "Barang terhapus permanen!" });
  });
});

// --- ENDPOINT AI: NUTRITION ---
app.post('/api/nutrition', async (req, res) => {
  const { ingredient } = req.body;
  if (!ingredient) return res.status(400).json({ error: 'Ingredient required' });

  try {
    const prompt = `Provide nutrition facts for 100g of "${ingredient}". 
      Return ONLY a JSON object with: 
      "cal" (calories), "p" (protein), "c" (carbs), "f" (fat), "emoji" (one matching emoji), 
      "shelf_life" (typical storage days in a fridge as an integer),
      "alg" (array of common allergens). 
      Example: {"cal":52, "p":0.3, "c":14, "f":0.2, "emoji":"🍎", "shelf_life":30, "alg":[]}
Reply ONLY with the raw JSON.`;

    const data = await callAiWithRetry('gemini-flash-latest', prompt);
    
    // Bersihkan markdown kalau ada
    const cleanData = data.replace(/```json|```/g, '').trim();
    res.json(JSON.parse(cleanData));
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ error: 'Failed to fetch nutrition data' });
  }
});

// --- ENDPOINT AI: RECIPE ---
app.post('/api/recipe', async (req, res) => {
  const { ingredients, allergies } = req.body;
  if (!ingredients || !ingredients.length) return res.status(400).json({ error: 'Ingredients required' });

  try {
    const prompt = `I am a student on a budget. Ingredients: ${ingredients.join(', ')}. Allergies: ${allergies.length ? allergies.join(', ') : 'none'}.
Return JSON: { "name": "NAME", "emoji": "...", "desc": "...", "tools": "...", "steps": "...", "cost": "..." }`;

    const data = await callAiWithRetry('gemini-flash-latest', prompt);
    const cleanData = data.replace(/```json|```/g, '').trim();
    res.json(JSON.parse(cleanData));
  } catch (error) {
    console.error("Recipe AI Error:", error);
    res.status(500).json({ error: 'Failed to generate recipe' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Campus Cook backend running on http://localhost:${PORT}`);
});