const searchForm = document.querySelector(".search-form");
const searchInput = document.getElementById("teacher-search");
const reviews = Array.from(document.querySelectorAll(".review-card"));
const noResults = document.getElementById("no-results");

if (searchInput instanceof HTMLInputElement) {
    searchInput.addEventListener("input", () => {
        const query = searchInput.value.trim().toLowerCase();
        let visibleReviews = 0;

        reviews.forEach(review => {
            const searchableText = review.dataset.search
                || review.textContent.trim().toLowerCase();
            const matches = !query || searchableText.includes(query);
            review.hidden = !matches;
            if (matches) {
                visibleReviews += 1;
            }
        });

        if (noResults instanceof HTMLElement) {
            noResults.hidden = visibleReviews > 0;
        }
    });
}

if (searchForm instanceof HTMLFormElement) {
    searchForm.addEventListener("submit", event => {
        event.preventDefault();
        const reviewsSection = document.querySelector(".reviews");
        if (reviewsSection instanceof HTMLElement) {
            reviewsSection.scrollIntoView({ behavior: "smooth" });
        }
    });
}
