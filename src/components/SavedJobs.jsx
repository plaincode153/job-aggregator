import { JobList } from "./JobList.jsx";
import { useOutletContext } from "react-router";


export function SavedJobs() {
    const { savedRows, getSavedJobsError } = useOutletContext();

    return (
        <div>
            {getSavedJobsError && <p>{getSavedJobsError}</p>}
            <JobList jobList={savedRows.map(savedRow => savedRow.data)} />
        </div>
    );
}
