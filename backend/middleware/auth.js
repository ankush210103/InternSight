const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Accepts the JWT from the httpOnly "authToken" cookie, or from an
// "Authorization: Bearer <token>" header (needed when the frontend and backend
// live on different domains and the browser blocks third-party cookies).
const auth = async (req, res, next) => {
  let token = req.cookies.authToken;

  const header = req.headers.authorization;
  if (!token && header && header.startsWith("Bearer ")) {
    token = header.slice(7);
  }

  if (!token) {
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    req.userId = user._id;
    next();
  } catch (err) {
    res.status(401).json({ message: "Token is not valid" });
  }
};

module.exports = auth;
