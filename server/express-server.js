import express from "express"
import cors from "cors";
import session from "express-session"

import savedJobsRouter from "./routes/savedJobs.js"
import authRouter from "./routes/auth.js"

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

app.use("/saved-jobs", savedJobsRouter)
app.use("/", authRouter)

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
