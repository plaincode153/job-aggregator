import express from "express"
import cors from "cors";
import session from "express-session"

import savedJobsRouter from "./routes/savedJobs.js"
import authRouter from "./routes/auth.js"
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db.js";
import { csrfMiddleware } from "./middleware/csrfMiddleware.js";
import helmet from "helmet";
import basicAuthMiddleware from "./middleware/basicAuthMiddleware.js";


const app = express()

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

if (process.env.NODE_ENV === "production") {
    app.use(basicAuthMiddleware);
}

app.use(express.static("dist"));

const PgStore = connectPgSimple(session)
const store = new PgStore({
    pool: pool,
    createTableIfMissing: true
})

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            connectSrc: [
                "'self'",
                "https://taxonomy.api.jobtechdev.se",
                "https://jobsearch.api.jobtechdev.se"
            ],
            imgSrc: [
                "'self'",
                "data:",
                "https://arbetsformedlingen.se"
            ]
        }
    }
}));

app.use(csrfMiddleware)

app.use(session({
    store: store,
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 24 * 7,
    }
}))

app.use(express.json())

app.use("/api/saved-jobs", savedJobsRouter);
app.use("/api", authRouter);

app.get("/{*path}", (req, res) => {
    res.sendFile("index.html", { root: "dist" })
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

export default app;
