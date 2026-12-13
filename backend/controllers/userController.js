const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

// In production the frontend and backend are usually on different sites
// (e.g. Netlify + Render), so the cookie must be SameSite=None; Secure.
const cookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
  };
};

exports.registerUser = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    if (![name, email, password].every((v) => typeof v === "string" && v.trim())) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword });
    await user.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    // Same message for unknown email and wrong password, so accounts can't be enumerated
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: TOKEN_TTL_MS / 1000,
    });
    res.cookie("authToken", token, { ...cookieOptions(), maxAge: TOKEN_TTL_MS });

    res.json({
      message: "Login successful",
      email: user.email,
      userId: user._id,
      username: user.name,
      token,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.logoutUser = async (req, res) => {
  try {
    res.clearCookie("authToken", cookieOptions());
    res.json({ message: "User logged out successfully" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
