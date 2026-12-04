import { JobList } from "./JobList.jsx";
import { useOutletContext } from "react-router";


export function SavedJobs() {
    const { savedRows } = useOutletContext();

    return (
        <div>
            <JobList jobList={savedRows.map(savedRow => savedRow.data)} />
        </div>
    );
}
