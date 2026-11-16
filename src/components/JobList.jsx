import fallbackLogo from "../assets/fallbackLogo.png";
import DOMPurify from "dompurify";
import { deleteJobAPI, postJobAPI } from "../api/api.js";
import { useEffect, useState } from "react";
import { getSavedJobsAPI } from "../api/api.js";
import { useOutletContext } from "react-router";

export function JobList({ jobList }) {
    const { savedRows, setSavedRows, layoutError } = useOutletContext();
    const [jobListError, setJobListError] = useState("")
    const [isPending, setIsPending] = useState(false)

    async function handleClick(job) {
        
        try {
            setIsPending(true)
            if (savedRows.some(savedRow => savedRow.data.id === job.id)) {
                let row = savedRows.find(savedRow => savedRow.data.id === job.id)
                await deleteJobAPI(row.id)
            } else {
                await postJobAPI(job)
            }
            const response = await getSavedJobsAPI()
            setSavedRows(response)
            setJobListError("")
        } catch (error) {
            setJobListError(error.message)
            console.error(error)
        } finally {
            setIsPending(false)
        }
    }

    if (jobList.length === 0) {
        return <p>No jobs matched your search. Try different keywords.</p>
    }

    return (
        <div>
            {jobListError && <p>{jobListError}</p>}
            {layoutError && <p>{layoutError}</p>}
            {jobList.map((job) => {

                return (
                    <details key={job.id}>
                        <summary className="bg-gray-200 my-1 py-1 pl-2 rounded-2xl">
                            <img
                                className="w-30 h-30 object-contain inline-block "
                                src={job.logo_url || fallbackLogo}
                                onError={(event) => {
                                    event.currentTarget.src = fallbackLogo
                                }}>
                            </img>

                            <h2>{job.headline || "Job title unavailable"}</h2>
                            <h3>Location: {job.workplace_address.municipality || "unavailable"}</h3>

                            <div className="my-1">
                                <button
                                    className="border rounded-md px-2 py-1 bg-white aria-pressed:bg-amber-300 focus-visible:outline-yellow-400 cursor-pointer"
                                    onClick={() => handleClick(job)}
                                    disabled={isPending}
                                    aria-pressed={savedRows.some(savedRow => savedRow.data.id === job.id)}
                                >Save job</button>
                                
                                {job.webpage_url
                                ? <a className=" ml-1.5 cursor-pointer border rounded-md inline-block px-2 py-1 bg-blue-200" href={job.webpage_url}>Apply here!</a>
                                : <p>link unavailable</p>
                            }
                            </div>

                        </summary>
                        <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(job.description?.text_formatted) || `<p>"Description unavailable"</p>` }} ></div>
                    </details>
                )
            })}
        </div >
    )
}
