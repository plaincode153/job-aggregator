import { describe, it, expect, beforeEach, vi, afterEach, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import { pool } from "../db.js";
import { registrationStore } from "../routes/auth.js";
import { postJobsStore } from "../routes/savedJobs.js";

beforeEach(async () => {
    if (process.env.DB_NAME !== "job_aggregator_test") {
        throw new Error("Not connected to the test database")
    }

        registrationStore.resetAll()
        postJobsStore.resetAll()

    await pool.query("DELETE FROM jobs")
    await pool.query("DELETE FROM users")
})

afterEach(() => {
    vi.restoreAllMocks()
})

afterAll(async () => {
    await pool.end()
})

describe("Authentication", () => {
    it("rejects unauthenticated requests", async () => {
        const response = await request(app).get("/api/saved-jobs");

        expect(response.status).toBe(401);
    })

    it("rejects requests that fail CSRF protection", async () => {
        const response = await request(app).post("/api/register").set("Origin", "https://evil.com")
        expect(response.status).toBe(403);
    })

    it("registration with an invalid email", async () => {
        const response = await request(app)
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello", password: "password123" })
        expect(response.status).toBe(400)
    })

    it("registration with a password too short", async () => {
        const response = await request(app)
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "pass123" })
        expect(response.status).toBe(400)
    })


    it("successful registration.", async () => {
        const response = await request(app)
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })
        expect(response.status).toBe(201)

    })

    it("duplicate registration", async () => {
        const response = await request(app)
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        const duplicateResponse = await request(app)
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        expect(duplicateResponse.status).toBe(409)
    })

    it("registers a user and signs in with the same credentials", async () => {
        const registrationResponse = await request(app)
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        expect(registrationResponse.status).toBe(201)

        const signInResponse = await request(app)
            .post("/api/sign-in")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        expect(signInResponse.status).toBe(200)
    })

    it("successfully signs out a user", async () => {
        const agent = request.agent(app)

        const registrationResponse = await agent
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        expect(registrationResponse.status).toBe(201)

        const signInResponse = await agent
            .post("/api/sign-in")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        expect(signInResponse.status).toBe(200)

        const signOutResponse = await agent
            .post("/api/sign-out")
            .set("Origin", process.env.ALLOWED_ORIGIN)

        expect(signOutResponse.status).toBe(200)
    })

})


describe("Save jobs", () => {
    it("successfully save a job and retrieve it", async () => {
        const agent = request.agent(app)

        const registrationResponse = await agent
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        expect(registrationResponse.status).toBe(201)


        const signInResponse = await agent
            .post("/api/sign-in")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "hello@example.com", password: "password123" })

        expect(signInResponse.status).toBe(200)

        vi.spyOn(globalThis, "fetch").mockResolvedValue({
            ok: true,
            json: async () => ({
                id: "test_job_123",
                headline: "Frontend Developer"
            })
        })

        const saveJobResponse = await agent
            .post("/api/saved-jobs")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ id: "test_job_123" })

        expect(saveJobResponse.status).toBe(201)

        const getJobsResponse = await agent
            .get("/api/saved-jobs")

        expect(getJobsResponse.status).toBe(200)
        expect(getJobsResponse.body.length).toBe(1)
        expect(getJobsResponse.body[0].data.id).toBe("test_job_123")
    })

    it("prevents users from accessing each other's saved jobs", async () => {
        const agentA = request.agent(app)
        const agentB = request.agent(app)

        const registrationResponseAgentA = await agentA
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "usera@example.com", password: "passwordA123" })

        expect(registrationResponseAgentA.status).toBe(201)

        const registrationResponseAgentB = await agentB
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "userb@example.com", password: "passwordB123" })

        expect(registrationResponseAgentB.status).toBe(201)

        const signInResponseAgentA = await agentA
            .post("/api/sign-in")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "usera@example.com", password: "passwordA123" })

        expect(signInResponseAgentA.status).toBe(200)

        const signInResponseAgentB = await agentB
            .post("/api/sign-in")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "userb@example.com", password: "passwordB123" })

        expect(signInResponseAgentB.status).toBe(200)

        vi.spyOn(globalThis, "fetch").mockResolvedValue({
            ok: true,
            json: async () => ({
                id: "test_job_123",
                headline: "Frontend Developer"
            })
        })

        const saveJobResponseAgentA = await agentA
            .post("/api/saved-jobs")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ id: "test_job_123" })

        expect(saveJobResponseAgentA.status).toBe(201)

        const getJobsResponseAgentA = await agentA
            .get("/api/saved-jobs")
        expect(getJobsResponseAgentA.status).toBe(200)

        const deleteJobResponseAgentB = await agentB
            .delete(`/api/saved-jobs/${getJobsResponseAgentA.body[0].id}`)
            .set("Origin", process.env.ALLOWED_ORIGIN)

        expect(deleteJobResponseAgentB.status).toBe(404)

        const getJobsResponseAgentB = await agentB.get("/api/saved-jobs")

        expect(getJobsResponseAgentB.status).toBe(200)
        expect(getJobsResponseAgentB.body.length).toBe(0)
    })

    it("Verifying that rate-limit for saved jobs is not exceeded", async () => {
        const agent = request.agent(app)

        await agent
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "user@example.com", password: "password123" })

        await agent
            .post("/api/sign-in")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "user@example.com", password: "password123" })


        for (let i = 0; i < 21; i++) {

            vi.spyOn(globalThis, "fetch").mockResolvedValue({
                ok: true,
                json: async () => ({
                    id: `test_job_${i}`,
                    headline: "Frontend Developer"
                })
            })

            const response = await agent
                .post("/api/saved-jobs")
                .set("Origin", process.env.ALLOWED_ORIGIN)
                .send({ id: `test_job_${i}` })
            if (i === 20) {
                expect(response.status).toBe(429)
            } else {
                expect(response.status).toBe(201)
            }

        }
    })

    it("rejects saving a job when the user reaches the saved-job quota", async () => {
        const agent = request.agent(app)

        await agent
            .post("/api/register")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "user@example.com", password: "password123" })

        await agent
            .post("/api/sign-in")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ email: "user@example.com", password: "password123" })

        const result = await pool.query("SELECT id FROM users WHERE email = $1", ["user@example.com"])
        for (let i = 0; i < 200; i++) {
            await pool.query("INSERT INTO jobs (data, users_id) VALUES ($1, $2)", [{ id: `test_job${i}` }, result.rows[0].id ])
        }

        vi.spyOn(globalThis, "fetch").mockResolvedValue({
                ok: true,
                json: async () => ({
                    id: `test_job_123`,
                    headline: "Frontend Developer"
                })
            })

        const response = await agent
            .post("/api/saved-jobs")
            .set("Origin", process.env.ALLOWED_ORIGIN)
            .send({ id: `test_job_123` })

        expect(response.status).toBe(403)

    })
})
