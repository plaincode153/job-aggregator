import { describe, it, expect, beforeEach, vi, afterEach, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import { pool } from "../db.js";
import { registrationStore } from "../routes/auth.js";

beforeEach(async () => {
    if (process.env.DB_NAME !== "job_aggregator_test") {
        throw new Error("Not connected to the test database")
    }

    registrationStore.resetAll()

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
        const response = await request(app).get("/saved-jobs");

        expect(response.status).toBe(401);
    })

    it("rejects requests that fail CSRF protection", async () => {
        const response = await request(app).post("/register").set("Origin", "https://evil.com")
        expect(response.status).toBe(403);
    })

    it("registration with an invalid email", async () => {
        const response = await request(app)
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello", password: "password123" })
        expect(response.status).toBe(400)
    })

    it("registration with a password too short", async () => {
        const response = await request(app)
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "pass123" })
        expect(response.status).toBe(400)
    })


    it("successful registration.", async () => {
        const response = await request(app)
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })
        expect(response.status).toBe(201)

    })

    it("duplicate registration", async () => {
        const response = await request(app)
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        const duplicateResponse = await request(app)
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        expect(duplicateResponse.status).toBe(409)
    })

    it("registers a user and signs in with the same credentials", async () => {
        const registrationResponse = await request(app)
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        expect(registrationResponse.status).toBe(201)

        const signInResponse = await request(app)
            .post("/sign-in")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        expect(signInResponse.status).toBe(200)
    })

    it("successfully signs out a user", async () => {
        const agent = request.agent(app)

        const registrationResponse = await agent
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        expect(registrationResponse.status).toBe(201)

        const signInResponse = await agent
            .post("/sign-in")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        expect(signInResponse.status).toBe(200)

        const signOutResponse = await agent
            .post("/sign-out")
            .set("Origin", "http://localhost:5173")

        expect(signOutResponse.status).toBe(200)
    })

})


describe("Save jobs", () => {
    it("successfully save a job and retrieve it", async () => {
        const agent = request.agent(app)

        const registrationResponse = await agent
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        expect(registrationResponse.status).toBe(201)


        const signInResponse = await agent
            .post("/sign-in")
            .set("Origin", "http://localhost:5173")
            .send({ email: "hello@example.com", password: "password123" })

        expect(signInResponse.status).toBe(200)

        vi.spyOn(globalThis, "fetch").mockResolvedValue({
            ok: true,
            json: async () => ({
                id: "test-job-123",
                headline: "Frontend Developer"
            })
        })

        const saveJobResponse = await agent
            .post("/saved-jobs")
            .set("Origin", "http://localhost:5173")
            .send({ id: "test-job-123" })

        expect(saveJobResponse.status).toBe(201)

        const getJobsResponse = await agent
            .get("/saved-jobs")

        expect(getJobsResponse.status).toBe(200)
        expect(getJobsResponse.body.length).toBe(1)
        expect(getJobsResponse.body[0].data.id).toBe("test-job-123")
    })

    it("prevents users from accessing each other's saved jobs", async () => {
        const agentA = request.agent(app)
        const agentB = request.agent(app)

        const registrationResponseAgentA = await agentA
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "usera@example.com", password: "passwordA123" })

        expect(registrationResponseAgentA.status).toBe(201)

        const registrationResponseAgentB = await agentB
            .post("/register")
            .set("Origin", "http://localhost:5173")
            .send({ email: "userb@example.com", password: "passwordB123" })

        expect(registrationResponseAgentB.status).toBe(201)

        const signInResponseAgentA = await agentA
            .post("/sign-in")
            .set("Origin", "http://localhost:5173")
            .send({ email: "usera@example.com", password: "passwordA123" })

        expect(signInResponseAgentA.status).toBe(200)

        const signInResponseAgentB = await agentB
            .post("/sign-in")
            .set("Origin", "http://localhost:5173")
            .send({ email: "userb@example.com", password: "passwordB123" })

        expect(signInResponseAgentB.status).toBe(200)

        vi.spyOn(globalThis, "fetch").mockResolvedValue({
            ok: true,
            json: async () => ({
                id: "test-job-123",
                headline: "Frontend Developer"
            })
        })

        const saveJobResponseAgentA = await agentA
            .post("/saved-jobs")
            .set("Origin", "http://localhost:5173")
            .send({ id: "test-job-123" })

        expect(saveJobResponseAgentA.status).toBe(201)

        const getJobsResponseAgentA = await agentA
            .get("/saved-jobs")
        expect(getJobsResponseAgentA.status).toBe(200)

        const deleteJobResponseAgentB = await agentB
            .delete(`/saved-jobs/${getJobsResponseAgentA.body[0].id}`)
            .set("Origin", "http://localhost:5173")

        expect(deleteJobResponseAgentB.status).toBe(404)

        const getJobsResponseAgentB = await agentB.get("/saved-jobs")

        expect(getJobsResponseAgentB.status).toBe(200)
        expect(getJobsResponseAgentB.body.length).toBe(0)
    })
})
