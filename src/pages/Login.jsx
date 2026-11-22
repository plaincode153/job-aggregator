import { Link, useOutletContext } from "react-router"
import { signInAPI, signOutAPI } from "../api/api.js"
import { useState } from "react"

export function SignIn() {
    const { setUserEmail, fetchSavedJobs, setSavedRows } = useOutletContext()
    const [errorMessage, setErrorMessage] = useState("")

    async function handleSignIn(event) {
        try {
            event.preventDefault()
            const formData = new FormData(event.currentTarget)
            const email = formData.get("email")
            const password = formData.get("password")
            let response = await signInAPI(email, password)
            setUserEmail(await response.text())
            setErrorMessage("")
            fetchSavedJobs()
        } catch (error) {
            setErrorMessage(error.message)
            console.error(error)
        }
    }

    async function handleSignOut() {
        try {
            await signOutAPI()
            setSavedRows([])
            setUserEmail("")
        } catch (error) {
            console.error(error)
        }
    }

    return (
        <div>
            <h1>Sign in</h1>
            <form onSubmit={handleSignIn}>
                <label htmlFor="email">Email</label>
                <input id="email" name="email" type="email" />
                <label htmlFor="password">Password</label>
                <input id="password" name="password" type="password" />
                <button type="submit">Sign in</button>
                {errorMessage && <p>{errorMessage}</p>}
            </form>
            <button type="button" onClick={handleSignOut}>Sign out</button>
            <div>
                <span>Register here: </span>
                <Link to="/register">Sign up</Link>
            </div>
        </div>
    )
}
