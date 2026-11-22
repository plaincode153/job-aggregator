
import { Navbar } from "./components/Navbar";
import { Outlet } from "react-router";
import { useEffect, useState } from "react";
import { getSavedJobsAPI, loginStateAPI } from "./api/api";

export default function Layout() {
    const [savedRows, setSavedRows] = useState([])
    const [getSavedJobsError, setGetSavedJobsError] = useState("")
    const [userEmail, setUserEmail] = useState("")

    async function fetchSavedJobs() {
        try {
            const response = await getSavedJobsAPI()
            setSavedRows(response)
            setGetSavedJobsError("")
        } catch (error) {
            setGetSavedJobsError(error.message)
            console.error(error)
        }
    }

    async function checkLoginState() {
        try {
            const response = await loginStateAPI()
            if (!response) return
            setUserEmail(response)
            fetchSavedJobs()
        } catch (error) {
            console.error(error)
        }
    }

    useEffect(() => {
        checkLoginState()
    }, [])

    return (
        <div className="font-sans">
            <Navbar userEmail={userEmail} />
            <main className="px-2 max-w-6xl mx-auto ">
                <Outlet context={{ savedRows, setSavedRows, getSavedJobsError, userEmail, setUserEmail, fetchSavedJobs }} />
            </main>
        </div>
    )
}
