import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { pool } from "../db.js";
import { z } from "zod"
import { rateLimit, MemoryStore } from "express-rate-limit";

const router = express.Router();

export const postJobsStore = new MemoryStore()
const postJobsLimiter = rateLimit({
    limit: 20,
    windowMs: 60000,
    store: postJobsStore
})

router.use((req, res, next) => {
    console.log(req.method, req.url)
    next()
})


router.post("/", authMiddleware, postJobsLimiter, async (req, res) => {

    const result = jobIDschema.safeParse(req.body)
    if (!result.success) {
        return res.status(400).send(result.error.issues[0].message)
    }
    let query = await pool.query("SELECT COUNT(*) FROM jobs WHERE users_id = $1", [req.session.userId])
    if (query.rows[0].count >= 200) return res.status(403).send("Maximum jobs saved.")
    const { id } = result.data
    const response = await fetch(`https://jobsearch.api.jobtechdev.se/ad/${id}`, {
        signal: AbortSignal.timeout(8000)
    })
    let job = await response.json()
    if (!response.ok) return res.status(job.status).send(job.message)
    await pool.query("INSERT INTO jobs (data, users_id) VALUES ($1, $2)", [job, req.session.userId])
    return res.status(201).end()
})

router.get("/", authMiddleware, async (req, res) => {
    let result = await pool.query("SELECT id, data from jobs WHERE users_id = $1", [req.session.userId])
    res.send(result.rows)
})

router.get("/count", authMiddleware, async (req, res) => {
    let result = await pool.query("SELECT count(jobs.id) FROM jobs WHERE jobs.users_id = $1", [req.session.userId])
    res.send(result.rows[0].count)
})

router.delete("/:id", authMiddleware, async (req, res) => {
    let id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) return res.status(400).send("Invalid job ID")
    const result = await pool.query("DELETE FROM jobs WHERE id = $1 AND users_id = $2", [id, req.session.userId])
    if (result.rowCount === 0) return res.status(404).send("Saved job not found")
    res.sendStatus(204)
})

/* SCHEMA */

const jobIDschema = z.object({
    id: z.string().regex(/^[a-zA-Z0-9_]+$/, "Invalid Job ID")
})

export default router;
