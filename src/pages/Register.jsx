import { registerAPI } from "../api/api"
import { useState } from "react"

export function Register() {
    const [errorMessage, setErrorMessage] = useState("")

    async function handleSubmit(event) {
        try {
            event.preventDefault()
            const formData = new FormData(event.currentTarget)
            const email = formData.get("email")
            const password = formData.get("password")
            await registerAPI(email, password)
            setErrorMessage("")
        } catch (error) {
            setErrorMessage(error.message)
            console.error(error)
        }
    }

    return (
        <div>
            <h1>Register</h1>
            <form onSubmit={handleSubmit}>
                <label htmlFor="email">Email</label>
                <input id="email" name="email" type="email" />
                <label htmlFor="password">Password</label>
                <input id="password" name="password" type="password" />
                <button type="submit">Register</button>
                {errorMessage && <p>{errorMessage}</p>}
            </form>
        </div>
    )
}
