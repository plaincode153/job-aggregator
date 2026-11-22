import express from "express"
import pg from "pg";
import cors from "cors";
import bcrypt from "bcrypt";
import session from "express-session"

const pool = new pg.Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
});

const app = express()

app.use(session({
    secret: "some-secret",
    resave: false,
    saveUninitialized: false,
}))

app.use(express.json())

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

function authMiddleware(req, res, next) {
    if (!req.session.userId) return res.status(401).send("Authentication required")
    next()
}

app.use("/saved-jobs", (req, res, next) => {
    console.log(req.method, req.url)
    next()
})

// POST routes
app.post("/sign-out", (req, res) => {
    req.session.destroy((error) => {
        if (error) return res.status(500).send("Failed to sign out")
        res.clearCookie("connect.sid")
        return res.sendStatus(200)
    })
})

app.post("/sign-in", async (req, res) => {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).send("empty email or password field")
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email])
    if (result.rowCount === 0) return res.status(401).send("Invalid credentials")
    if (!await bcrypt.compare(password, result.rows[0].password_hash)) return res.status(401).send("Invalid credentials")
    req.session.userId = result.rows[0].id
    return res.status(200).send(result.rows[0].email)
})

app.post("/register", async (req, res) => {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).send("empty email or password field")
    const passwordHash = await bcrypt.hash(password, 12)
    await pool.query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", [email, passwordHash])
    return res.status(201).end()
})

app.post("/saved-jobs", authMiddleware, async (req, res) => {
    const job = req.body
    if (!job?.id) return res.status(400).send("Job ID is required")
    await pool.query("INSERT INTO jobs (data, users_id) VALUES ($1, $2)", [job, req.session.userId])
    return res.status(201).end()
})

// GET routes
app.get("/login-state", authMiddleware, async (req, res) => {
    let response = await pool.query("SELECT * FROM users WHERE id = $1", [req.session.userId])
    return res.status(200).send(response.rows[0].email)
})

app.get("/saved-jobs", authMiddleware, async (req, res) => {
    let result = await pool.query("SELECT * from jobs WHERE users_id = $1", [req.session.userId])
    res.send(result.rows)
})

app.get("/saved-jobs/count", authMiddleware, async (req, res) => {
    let result = await pool.query("SELECT count(jobs.id) FROM jobs WHERE jobs.users_id = $1", [req.session.userId])
    res.send(result.rows[0].count)
})

// DELETE routes
app.delete("/saved-jobs/:id", authMiddleware, async (req, res) => {
    let id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) return res.status(400).send("Invalid job ID")
    const result = await pool.query("DELETE FROM jobs WHERE id = $1 AND users_id = $2", [id, req.session.userId])
    if (result.rowCount === 0) return res.status(404).send("Saved job not found")
    res.sendStatus(204)
})

app.use((err, req, res, _next) => {
    console.log(err)
    console.error(err.message)
    if (err.code === "23514" && err.constraint === "jobs_data_has_id") return res.status(400).send("job object doesn't have ID.")
    if (err.code === "23505" && err.constraint === "users_email_key") return res.status(409).send("Email is already registered!")
    if (err.code === "23505" && err.constraint === "unique_job") return res.status(409).send("Job is already saved")
    if (err.code === "23503" && err.constraint === "jobs_users_id_fkey") return res.status(409).send("User doesn't exist!")


    res.status(500).send("Internal server error")
})

app.listen(3000, () => {
    console.log("Express server running on port 3000")
})
