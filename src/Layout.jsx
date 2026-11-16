
import { Navbar } from "./components/Navbar";
import { Outlet } from "react-router";
import { useEffect, useState } from "react";
import { getSavedJobsAPI } from "./api/api";

export default function Layout() {
    const [savedRows, setSavedRows] = useState([])
    const [layoutError, setLayoutError] = useState("")

    useEffect(() => {
        async function getSavedJobs() {
            try {
                const response = await getSavedJobsAPI()
                setSavedRows(response)
                setLayoutError("")
            } catch (error) {
                setLayoutError(error.message)
                console.error(error)
            }
        }

        getSavedJobs()
    }, [])

    return (
        <div className="font-sans">
            <Navbar />
            <main className="px-2 max-w-6xl mx-auto ">
                <Outlet context={{ savedRows, setSavedRows, layoutError }} />
            </main>
        </div>
    )
}
