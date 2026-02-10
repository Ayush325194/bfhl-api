const express = require("express");
const cors = require("cors");
const axios = require("axios");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const EMAIL = process.env.EMAIL;

/* ---------------------- VALIDATION HELPERS ---------------------- */

const requireSingleKey = (body) => {
  if (!body || typeof body !== "object")
    throw new Error("Body must be a JSON object");

  const keys = Object.keys(body);
  if (keys.length !== 1)
    throw new Error("Request must contain exactly one key");

  return keys[0];
};

const ensureInteger = (n) => {
  if (!Number.isInteger(n) || n < 0)
    throw new Error("Expected non-negative integer");
};

const ensureArray = (arr) => {
  if (!Array.isArray(arr) || arr.length === 0)
    throw new Error("Expected non-empty array");
};

const ensureString = (str) => {
  if (typeof str !== "string" || !str.trim())
    throw new Error("Expected non-empty string");
};

/* ---------------------- MATH HELPERS ---------------------- */

const generateFibonacci = (count) => {
  const result = [];
  for (let i = 0; i < count; i++) {
    if (i < 2) result.push(i);
    else result.push(result[i - 1] + result[i - 2]);
  }
  return result;
};

const isPrimeNumber = (num) => {
  if (num < 2) return false;
  for (let i = 2; i <= Math.sqrt(num); i++)
    if (num % i === 0) return false;
  return true;
};

const gcd = (a, b) => (!b ? a : gcd(b, a % b));

const findHCF = (arr) => arr.reduce((acc, val) => gcd(acc, val));

const findLCM = (arr) =>
  arr.reduce((acc, val) => (acc * val) / gcd(acc, val));

/* ---------------------- AI SERVICE ---------------------- */

async function getAIWord(question) {
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`;

  const payload = {
    contents: [
      {
        parts: [{ text: `${question}. Reply using ONLY one word.` }]
      }
    ]
  };

  const response = await axios.post(endpoint, payload);

  const rawText =
    response.data.candidates?.[0]?.content?.parts?.[0]?.text || "";

  return rawText.split(/\s+/)[0].replace(/[^\w]/g, "");
}

/* ---------------------- OPERATION HANDLERS ---------------------- */

const operations = {
  fibonacci: async (value) => {
    ensureInteger(value);
    return generateFibonacci(value);
  },

  prime: async (value) => {
    ensureArray(value);
    return value.filter(n => Number.isInteger(n) && isPrimeNumber(n));
  },

  hcf: async (value) => {
    ensureArray(value);
    return findHCF(value);
  },

  lcm: async (value) => {
    ensureArray(value);
    return findLCM(value);
  },

  AI: async (value) => {
    ensureString(value);
    return await getAIWord(value);
  }
};

/* ---------------------- ROUTES ---------------------- */

app.get("/health", (req, res) => {
  res.status(200).json({
    is_success: true,
    official_email: EMAIL
  });
});

app.post("/bfhl", async (req, res) => {
  try {
    const key = requireSingleKey(req.body);

    if (!operations[key])
      return res.status(400).json({
        is_success: false,
        message: "Unsupported operation"
      });

    const result = await operations[key](req.body[key]);

    res.status(200).json({
      is_success: true,
      official_email: EMAIL,
      data: result
    });

  } catch (err) {
    res.status(400).json({
      is_success: false,
      message: err.message
    });
  }
});

app.listen(PORT, () =>
  console.log(`Server started on port ${PORT}`)
);
