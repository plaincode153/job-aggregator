import express from "express";
import bcrypt from "bcrypt";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { pool } from "../db.js";
import { z } from "zod"
import { rateLimit, MemoryStore } from "express-rate-limit"

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 1000 * 60 * 15,
    limit: 10,
    skipSuccessfulRequests: true
})

export const registrationStore = new MemoryStore();
const registrationLimiter = rateLimit({
    windowMs: 1000 * 60 * 15,
    limit: 5,
    store: registrationStore
})

router.post("/sign-out", (req, res) => {
    req.session.destroy((error) => {
        if (error) return res.status(500).send("Failed to sign out")
        res.clearCookie("connect.sid")
        return res.sendStatus(200)
    })
})

router.post("/sign-in", loginLimiter, async (req, res, next) => {
    const result = loginSchema.safeParse(req.body)
    if (!result.success) {
        let fieldErrors = z.flattenError(result.error).fieldErrors
        const message = Object.values(fieldErrors).flat().join(", ")
        return res.status(400).send(message)
    }
    const { email, password } = result.data
    const response = await pool.query("SELECT * FROM users WHERE email = $1", [email])
    if (response.rowCount === 0) return res.status(401).send("Invalid credentials")
    if (!await bcrypt.compare(password, response.rows[0].password_hash)) return res.status(401).send("Invalid credentials")
    req.session.regenerate((error) => {
        if (error) return next(error)
        req.session.userId = response.rows[0].id
        return res.status(200).send(response.rows[0].email)
    })
})


router.post("/register", registrationLimiter, async (req, res) => {
    const result = registerSchema.safeParse(req.body)
    if (!result.success) {
        let fieldErrors = z.flattenError(result.error).fieldErrors
        const message = Object.values(fieldErrors).flat().join(", ");
        return res.status(400).send(message)
    }
    const { email, password } = result.data
    const passwordHash = await bcrypt.hash(password, 12)
    await pool.query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", [email, passwordHash])
    return res.status(201).end()
})

router.get("/login-state", authMiddleware, async (req, res) => {
    let response = await pool.query("SELECT * FROM users WHERE id = $1", [req.session.userId])
    return res.status(200).send(response.rows[0].email)
})

/* SCHEMA */
const registerSchema = z.object({
    email: z.email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters long")
});

const loginSchema = z.object({
    email: z.email("Enter a valid email address"),
    password: z.string().min(1)
})

export default router;
