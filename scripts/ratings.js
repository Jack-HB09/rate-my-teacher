function addreview(teacher, date, subject, reviewtitle, reviewtext, ratings) {
    try {
        const container = document.getElementById("review-container");
        
        if (!container) {
            console.error("❌ No element with id='review-container' found");
            return;
        }

        const reviewElement = document.createElement("section");
        reviewElement.classList.add("reviews");

        const ratingCategories = [
            ["subjectknowledge", "Subject Knowledge"],
            ["communication", "Communication"],
            ["organisation", "Organisation"],
            ["supportiveness", "Supportiveness"],
            ["engagement", "Engagement"]
        ];
        const teacherid = 1
        const ratingsHTML = ratingCategories.map(([key, label]) => {
            const score = Math.max(0, Math.min(5, Number(ratings[key]) || 0));
            const stars = "★".repeat(score) + "☆".repeat(5 - score);
            return `
                <div class="rating">
                    <p class="review-rating-label">${label}</p>
                    <div class="review-rating-stars">${stars}</div>
                </div>
            `;
        }).join("");

        reviewElement.innerHTML = `
    <a class="reviewed-teacher filterable" href="teachers.html?teacher=${teacherid}">${teacher}</a>
    <div class="review-meta">
        <p class="updated-on">Updated on: ${date}</p>
        <h2 class="reviewed-subject filterable">${subject}</h2>
    </div>
    <h1 class="review-header">${reviewtitle}</h1>
    <p class="review">${reviewtext}</p>
    <div class="review-ratings-wrapper">
        <section class="review-rating">
            ${ratingsHTML}
        </section>
    </div>
    <p class="close-review"></p>
`;

        container.appendChild(reviewElement);
        console.log("✅ Review added successfully");
    } catch (err) {
        console.error("❌ Error while adding review:", err);
    }
}