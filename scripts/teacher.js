const teachers = [
    {
        id: "1",
        name: "Regan Smith",
        image: "images/teacher.jpg",
        description: "A supportive teacher who makes lessons clear, engaging, and useful.",
        ratings: {
            subjectKnowledge: 4,
            communication: 5,
            organisation: 5,
            supportiveness: 5,
            engagement: 5
        }
    }
];

const teacherRatingCategories = [
    ["subjectKnowledge", "Subject Knowledge"],
    ["communication", "Communication"],
    ["organisation", "Organisation"],
    ["supportiveness", "Supportiveness"],
    ["engagement", "Engagement"]
];

function addTeacher(teacherData, container = document.getElementById("teacher-card")) {
    if (!(container instanceof HTMLElement)) {
        throw new Error("The teacher profile container was not found.");
    }

    if (
        !teacherData
        || typeof teacherData.name !== "string"
        || typeof teacherData.image !== "string"
        || typeof teacherData.description !== "string"
        || !teacherData.ratings
        || typeof teacherData.ratings !== "object"
    ) {
        throw new TypeError("Teacher data must include a name, image, description, and ratings.");
    }

    const profile = document.createElement("article");
    profile.className = "teacher-profile";

    const heading = document.createElement("div");
    heading.className = "teacher-profile-heading";

    const image = document.createElement("img");
    image.className = "teacher-profile-image";
    image.src = teacherData.image;
    image.alt = `Photo of ${teacherData.name}`;

    const introduction = document.createElement("div");
    const name = document.createElement("h1");
    name.className = "teacher-profile-name";
    name.textContent = teacherData.name;

    const description = document.createElement("p");
    description.className = "teacher-profile-description";
    description.textContent = teacherData.description;

    introduction.append(name, description);
    heading.append(image, introduction);
    profile.append(heading);

    const ratings = document.createElement("div");
    ratings.className = "teacher-profile-ratings";
    ratings.setAttribute("aria-label", "Teacher ratings");

    teacherRatingCategories.forEach(([key, label]) => {
        const numericRating = Number(teacherData.ratings[key] ?? 0);
        const score = Number.isFinite(numericRating)
            ? Math.max(0, Math.min(5, Math.round(numericRating)))
            : 0;
        const rating = document.createElement("div");
        rating.className = "teacher-profile-rating";

        const ratingLabel = document.createElement("p");
        ratingLabel.className = "teacher-profile-rating-label";
        ratingLabel.textContent = label;

        const stars = document.createElement("div");
        stars.className = "teacher-profile-rating-stars";
        stars.setAttribute("role", "img");
        stars.setAttribute("aria-label", `${score} out of 5 stars`);

        const filledStars = document.createElement("span");
        filledStars.textContent = "★".repeat(score);
        const emptyStars = document.createElement("span");
        emptyStars.className = "empty";
        emptyStars.textContent = "★".repeat(5 - score);
        stars.append(filledStars, emptyStars);

        rating.append(ratingLabel, stars);
        ratings.append(rating);
    });

    profile.append(ratings);
    container.replaceChildren(profile);
    document.title = `${teacherData.name} | RateMyTeacher`;
}

const selectedTeacherId = new URLSearchParams(window.location.search).get("teacher") || "1";
const selectedTeacher = teachers.find(teacher => teacher.id === selectedTeacherId);
const teacherCard = document.getElementById("teacher-card");

if (selectedTeacher) {
    addTeacher(selectedTeacher, teacherCard);
} else if (teacherCard instanceof HTMLElement) {
    const message = document.createElement("p");
    message.className = "teacher-profile-message";
    message.textContent = "Teacher details could not be found.";
    teacherCard.append(message);
} else {
    throw new Error("The teacher profile container was not found.");
}
