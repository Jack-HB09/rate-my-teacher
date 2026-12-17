const reviewContainer = document.getElementById("review-container");
reviewContainer?.classList.add("reviews");

async function loadreviews() {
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

    const reviews = result.data?.reviews;
    if (!Array.isArray(reviews)) {
        throw new TypeError("The reviews response is invalid.");
    }

    if (typeof window.addreview !== "function") {
        throw new Error("The review renderer is not available.");
    }

    reviewContainer?.replaceChildren();

    reviews.forEach(review => {
        window.addreview(
            review.teachername,
            review.updated_on,
            review.title,
            review.text,
            review.ratings,
            reviewContainer,
            Number(review.teacher_id)
        );
    });
}

loadreviews().catch(error => {
    console.error(error);
});