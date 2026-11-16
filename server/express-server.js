import express from "express"
import pg from "pg";
import cors from "cors";

const pool = new pg.Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
});

const app = express()
app.use(express.json())
app.use(cors({
    origin: "http://localhost:5173"
}))

app.use("/jobs", (req, res, next) => {
    console.log(req.method, req.url)
    next()
})

app.post("/jobs/", async (req, res) => {
    const job = req.body
    if (!job?.id) return res.status(400).send("Job ID is required")
    let insertResult = await pool.query("INSERT INTO jobs (data) VALUES ($1) RETURNING *", [job])
    return res.status(201).send(job)
})

app.get("/jobs", async (req, res) => {
    let queryResult = await pool.query("SELECT * from jobs")
    res.send(queryResult.rows)
})

app.delete("/jobs/:id", async (req, res) => {
    let id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) return res.status(400).send("Invalid job ID")
    const result = await pool.query("DELETE FROM jobs WHERE id = $1", [id])
    if (result.rowCount === 0) return res.status(404).send("Saved job not found")
    res.sendStatus(204)
})

app.use((err, req, res, next) => {
    console.error(err.message)
    if (err.code === "23505") {
        return res.status(409).send("Job is already saved")
    }
    res.status(500).send("Internal server error")
})

app.listen(3000, () => {
    console.log("Express server running on port 3000")
})
