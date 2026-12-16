const review_container = document.getElementById("reviews-container")

async function loadreviews(limit=10, offset=0){
    await window.teacherPageReady;

    const teacherProfile = document.querySelector(".teacher-profile");
    if (!(teacherProfile instanceof HTMLElement)) {
        throw new Error("Teacher profile is not available.");
    }

    const teacherId = teacherProfile.dataset.teacherId;
    const response = await fetch(`scripts/php/get_reviews.php?id=${encodeURIComponent(teacherId)}`,{
        method: "GET",
        headers: { "Accept": "application/json" },
        cache: "no-store",
    })
    const result = await response.json()
    if (!response.ok) {
        throw new Error(result?.message?.body || "Unable to load reviews.");
    }
    console.log(result)
}

loadreviews().catch(error => {
    console.error(error);
});