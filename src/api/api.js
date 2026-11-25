
export async function jobSearchAPI(query, selectedRegionID, offset, setHasMore, selectedMunicipalityIDs, activeGroupIDs, activeFieldID, abroad, remote, hireWorkplace, experience, unspecifiedSwedenWorkplace, drivingLicenseRequired, larling, trainee, franchise, openForAll, sort) {
    const regionFilter = selectedRegionID ? `&region=${selectedRegionID}` : ""
    const occupationFieldFilter = activeFieldID ? `&occupation-field=${activeFieldID}` : ""
    const municipalityFilter = selectedMunicipalityIDs.length > 0
        ? selectedMunicipalityIDs.map((municipalityID) => `&municipality=${municipalityID}`).join("")
        : ""
    const occupationGroupFilter = activeGroupIDs.length > 0
        ? activeGroupIDs.map((groupID) => `&occupation-group=${groupID}`).join("")
        : ""

    const traineeFilter = trainee === "" ? "" : `&trainee=${trainee}`
    const remoteFilter = remote === "" ? "" : `&remote=${remote}`
    const larlingFilter = larling === "" ? "" : `&larling=${larling}`
    const franchiseFilter = franchise === "" ? "" : `&franchise=${franchise}`
    const hireWorkplaceFilter = hireWorkplace === "" ? "" : `&hire-work-place=${hireWorkplace}`
    const drivingLicenseRequiredFilter = drivingLicenseRequired === "" ? "" : `&driving-license-required=${drivingLicenseRequired}`
    const experienceFilter = experience === "" ? "" : `&experience=${experience}`
    const openForAllFilter = openForAll === "" ? "" : `&open_for_all=${openForAll}`
    const abroadFilter = abroad ? "&abroad=true" : ""
    const unspecifiedSwedenWorkplaceFilter = unspecifiedSwedenWorkplace ? "&unspecified-sweden-workplace=true" : ""
    const sortFilter = sort === "" ? "" : `&sort=${sort}`

    const response = await fetch(`https://jobsearch.api.jobtechdev.se/search?q=${query}&offset=${offset}&limit=20${regionFilter}${municipalityFilter}${occupationGroupFilter}${occupationFieldFilter}${traineeFilter}${remoteFilter}${larlingFilter}${franchiseFilter}${hireWorkplaceFilter}${drivingLicenseRequiredFilter}${experienceFilter}${openForAllFilter}${abroadFilter}${unspecifiedSwedenWorkplaceFilter}${sortFilter}`)
    if (!response.ok) {
        throw new Error("Failed to fetch jobs")
    }
    const data = await response.json()

    if (offset + 20 >= data.total.value) {
        setHasMore(false)
    } else {
        setHasMore(true)
    }

    return data
}

export async function getRegions() {
    const response = await fetch(`https://taxonomy.api.jobtechdev.se/v1/taxonomy/specific/concepts/region?related-ids=i46j_HmG_v64&relation=narrower`)
    if (!response.ok) {
        throw new Error("Failed to fetch regions")
    }
    const data = response.json()
    return data
}

export async function getMunicipalities(regionID) {
    const response = await fetch(`https://taxonomy.api.jobtechdev.se/v1/taxonomy/specific/concepts/municipality?related-ids=${regionID}&relation=narrower`)
    if (!response.ok) {
        throw new Error("Failed to fetch municipalities")
    }
    const data = response.json()
    return data
}

export async function getOccupationFields() {
    const response = await fetch(`https://taxonomy.api.jobtechdev.se/v1/taxonomy/main/concepts?type=occupation-field`)
    if (!response.ok) {
        throw new Error("Failed to fetch occupation fields")
    }
    const data = await response.json()
    return data
}

export async function getOccupationGroups(occupationFieldID) {
    const response = await fetch(`https://taxonomy.api.jobtechdev.se/v1/taxonomy/main/concepts?related-ids=${occupationFieldID}&relation=narrower`)
    if (!response.ok) {
        throw new Error("Failed to fetch occupation groups")
    }
    const data = await response.json()
    return data
}

/* express backend */

export async function loginStateAPI() {
    const response = await fetch("http://localhost:3000/login-state", {
        method: "GET",
        credentials: "include"
    })
    if (!response.ok) {
        return null
    }
    return response.text()
}

export async function signOutAPI() {
    const response = await fetch("http://localhost:3000/sign-out", {
        method: "POST",
        credentials: "include"
    })
    if (!response.ok) {
        throw new Error(await response.text())
    }
}

export async function signInAPI(email, password) {
    const response = await fetch("http://localhost:3000/sign-in", {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
    })
    if (!response.ok) {
        throw new Error(await response.text())
    }
    return response
}

export async function registerAPI(email, password) {
    const response = await fetch("http://localhost:3000/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
    })
    if (!response.ok) {
        throw new Error(await response.text())
    }
}

export async function getSavedJobsAPI() {
    const response = await fetch("http://localhost:3000/saved-jobs", {
        credentials: "include",
    })
    if (!response.ok) {
        throw new Error(await response.text())
    }
    return response.json()
}

export async function postJobAPI(jobID) {
    const response = await fetch(`http://localhost:3000/saved-jobs`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ id: jobID })
    })
    if (!response.ok) {
        throw new Error(await response.text())
    }
}

export async function deleteJobAPI(databaseID) {
    const response = await fetch(`http://localhost:3000/saved-jobs/${databaseID}`, {
        method: "DELETE",
        credentials: "include"
    })
    if (!response.ok) {
        throw new Error(await response.text())
    }
}

