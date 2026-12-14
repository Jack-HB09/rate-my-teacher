async function loadTeachers(limit = 10, offset = 0) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new RangeError("Teacher limit must be between 1 and 100.");
    }
    if (!Number.isInteger(offset) || offset < 0) {
        throw new RangeError("Teacher offset cannot be negative.");
    }

    const parameters = new URLSearchParams({
        limit: String(limit),
        offset: String(offset)
    });

    const response = await fetch(`scripts/php/get_teachers.php?${parameters}`, {
        method: "GET",
        headers: { "Accept": "application/json" },
        cache: "no-store"
    });
    const result = await response.json();

    if (
        !response.ok
        || !result.message
        || result.message.success !== true
        || !result.data
        || !Array.isArray(result.data.teachers)
    ) {
        throw new Error(
            result.message?.body
            || `Unable to load teachers: ${response.status}`
        );
    }

    return result.data.teachers;
}

async function loadSubjects() {
    const response = await fetch("scripts/subject.json", { cache: "no-store" });
    if (!response.ok) {
        throw new Error("Unable to load subjects.");
    }
    return response.json();
}

function getSubjectName(subjectId, subjects) {
    const entry = Object.entries(subjects).find(([, id]) => Number(id) === Number(subjectId));
    return entry ? entry[0] : "Unknown subject";
}

async function renderTeachers() {
    const container = document.getElementById("teachers-list");
    const searchInput = document.getElementById("teacher-search");
    const searchForm = document.querySelector(".search-form");
    const noResults = document.getElementById("no-results");

    if (!(container instanceof HTMLElement) || !(searchInput instanceof HTMLInputElement)) {
        return;
    }

    try {
        const [teachers, subjects] = await Promise.all([loadTeachers(100, 0), loadSubjects()]);

        const cards = teachers.map(teacher => {
            const teacherId = Number(teacher.teacher_id);
            const name = String(teacher.username || "Unknown teacher");
            const subject = getSubjectName(teacher.subject, subjects);
            const average = Number.isFinite(Number(teacher.average_rating))
                ? Number(teacher.average_rating)
                : 0;

            const card = document.createElement("article");
            card.className = "teacher-list-card";
            card.dataset.search = `${name} ${subject}`.toLowerCase();

            const nameLink = document.createElement("a");
            nameLink.className = "teacher-list-name";
            nameLink.href = `teacher.html?teacher=${encodeURIComponent(String(teacherId))}`;
            nameLink.textContent = name;

            const subjectLabel = document.createElement("p");
            subjectLabel.className = "teacher-list-subject";
            subjectLabel.textContent = subject;

            const rating = document.createElement("div");
            rating.className = "teacher-list-rating";
            const ratingLabel = document.createElement("span");
            ratingLabel.textContent = "Average rating";
            const stars = document.createElement("div");
            stars.className = "teacher-list-stars";
            new window.RatingStars(stars, average).render();
            const score = document.createElement("strong");
            score.textContent = `${average.toFixed(1)} / 5`;
            rating.append(ratingLabel, stars, score);

            card.append(nameLink, subjectLabel, rating);
            return card;
        });

        container.replaceChildren(...cards);

        const filterCards = () => {
            const query = searchInput.value.trim().toLowerCase();
            let visible = 0;
            cards.forEach(card => {
                const matches = !query || card.dataset.search.includes(query);
                card.hidden = !matches;
                if (matches) visible += 1;
            });
            noResults.hidden = visible > 0;
        };

        searchInput.addEventListener("input", filterCards);
        if (searchForm instanceof HTMLFormElement) {
            searchForm.addEventListener("submit", event => {
                event.preventDefault();
                filterCards();
            });
        }
        filterCards();
    } catch (error) {
        container.textContent = "Unable to load teachers.";
        console.error("Unable to load teachers.", error);
    }
}

renderTeachers();