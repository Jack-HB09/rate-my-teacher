const searchForm = document.querySelector(".search-form");
const searchInput = document.getElementById("teacher-search");
const reviews = Array.from(document.querySelectorAll(".review-card"));
const noResults = document.getElementById("no-results");

searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    let visibleReviews = 0;

    reviews.forEach(review => {
        const matches = !query || review.dataset.search.includes(query);
        review.hidden = !matches;
        if (matches) {
            visibleReviews += 1;
        }
    });

    noResults.hidden = visibleReviews > 0;
});

searchForm.addEventListener("submit", event => {
    event.preventDefault();
    document.getElementById("reviews").scrollIntoView({ behavior: "smooth" });
});
