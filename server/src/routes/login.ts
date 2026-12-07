import { compare } from "bcryptjs";
import { Router } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
// This route handles user authentication. It accepts a POST request with email and password, verifies the credentials against the database, and returns a JWT token if successful. If the credentials are invalid or an error occurs, it responds with an appropriate error message.
const router = Router();

// its a post request to the /login endpoint
router.post("/login", async (req, res) => {
  try {
    // Extract email and password from the request body
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    // Query the database for a user with the provided email
    const result = await pool.query(
      "SELECT id, name, email, role, password_hash FROM users WHERE email = $1",
      [String(email).toLowerCase()],
    );
    const user = result.rows[0];

    // Same message for "no such user" and "wrong password" so attackers learn nothing
    const ok = user && (await compare(password, user.password_hash));
    if (!ok)
      return res.status(401).json({ error: "Invalid email or password" });

    // Create a JWT token with user information and a 12-hour expiration
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: "12h" },
    );
    // Respond with the token and user information
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /auth/me - "is the token I'm holding still any good?"
//
// getMe() in constants/api.ts has been calling this since I wrote it, but the
// endpoint was never here, so it answered 404. Now it works.
//
// The app saves the user on the device so it can show a name without waiting
// for the server. A saved user proves nothing on its own though - the token
// beside it only lasts 12 hours. This is how the app asks.
//
// requireAuth has already checked the token by the time we get here, so
// reaching this line at all is the answer. 401 means log in again.
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
  // Read straight off the token, so no database trip. We signed it and
  // verified it a moment ago, so what is inside it can be trusted.
});

export default router;
