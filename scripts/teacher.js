async function loadTeachers(limit = 10, offset = 0) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new RangeError("Teacher limit must be between 1 and 100.");
    }
    if (!Number.isInteger(offset) || offset < 0) {
        throw new RangeError("Teacher offset cannot be negative.");
    }

    const teacherId = new URLSearchParams(window.location.search).get("teacher");
    const parameters = new URLSearchParams({ limit: "100", offset: "0" });
    if (teacherId !== null) {
        parameters.set("teacher_id", teacherId);
    }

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
const teacherRatingCategories = [
    ["subjectKnowledge", "Subject Knowledge"],
    ["communication", "Communication"],
    ["organisation", "Organisation"],
    ["supportiveness", "Supportiveness"],
    ["engagement", "Engagement"]
];

async function loadSubjects() {
  const response = await fetch('scripts/subject.json', { cache: 'no-store' });
  
  if (!response.ok) {
    throw new Error(`Failed to load subjects: ${response.status} ${response.statusText}`);
  }
  
  const subjects = await response.json();
  
  if (!subjects || typeof subjects !== 'object' || Array.isArray(subjects)) {
    throw new TypeError('The subject data is invalid.');
  }
  
  return subjects;
}

function getSubjectName(subjectId, subjects) {
  const entry = Object.entries(subjects).find(([, id]) => id === subjectId);
  return entry ? entry[0] : 'Unknown subject';
}


async function addTeacher(teacherData, container = document.getElementById("teacher-card")) {
    if (!(container instanceof HTMLElement)) {
        throw new Error("The teacher profile container was not found.");
    }

    const teacherId = teacherData?.teacher_id;
    const teacherName = teacherData?.username;
    const subjectId = teacherData?.subject;
    const averageRating = Number(teacherData?.average_rating) || 0;
    const hasValidTeacherId = Number.isInteger(Number(teacherId));

    if (
        !teacherData
        || typeof teacherName !== "string"
        || !hasValidTeacherId
        || !Number.isInteger(Number(subjectId))
    ) {
        throw new TypeError("Teacher data must include an ID, name, and subject.");
    }

    const profile = document.createElement("article");
    profile.className = "teacher-profile";
    profile.dataset.teacherId = String(teacherId);

    const hiddenId = document.createElement("span");
    hiddenId.className = "teacher-id";
    hiddenId.hidden = true;
    hiddenId.dataset.teacherId = String(teacherId);
    hiddenId.textContent = String(teacherId);

    const heading = document.createElement("div");
    heading.className = "teacher-profile-heading";


    const introduction = document.createElement("div");
    introduction.className = "teacher-profile-introduction";

    const nameElement = document.createElement("h1");
    nameElement.className = "teacher-profile-name";
    nameElement.textContent = teacherName;

    const subjectElement = document.createElement("p");
    subjectElement.className = "teacher-profile-subject";
    try {
        const subjects = await loadSubjects();
        subjectElement.textContent = getSubjectName(subjectId, subjects);
    } catch (error) {
        console.error("Unable to load the teacher subject.", error);
        subjectElement.textContent = "Unknown subject";
    }
    const description = document.createElement("p");
    description.className = "teacher-profile-description";
    description.textContent = `${averageRating.toFixed(1)} out of 5 average rating`;

    introduction.append(nameElement, subjectElement, description);
    heading.append(introduction);
    profile.append(hiddenId, heading);

    const ratings = document.createElement("div");
    ratings.className = "teacher-profile-ratings";
    ratings.setAttribute("aria-label", "Teacher ratings");

    teacherRatingCategories.forEach(([key, label]) => {
        const score = Number.isFinite(averageRating) ? averageRating : 0;
        const rating = document.createElement("div");
        rating.className = "teacher-profile-rating";

        const ratingLabel = document.createElement("p");
        ratingLabel.className = "teacher-profile-rating-label";
        ratingLabel.textContent = label;

        const stars = document.createElement("div");
        stars.className = "teacher-profile-rating-stars";
        new window.RatingStars(stars, score).render();

        rating.append(ratingLabel, stars);
        ratings.append(rating);
    });

    profile.append(ratings);
    container.replaceChildren(profile);
    document.title = `${teacherName} | RateMyTeacher`;
}

async function initialiseTeacherPage() {
    const selectedTeacherId = new URLSearchParams(window.location.search).get("teacher");
    const teacherCard = document.getElementById("teacher-card");

    if (!(teacherCard instanceof HTMLElement)) {
        throw new Error("The teacher profile container was not found.");
    }

    if (!selectedTeacherId) {
        teacherCard.textContent = "A teacher ID is required.";
        return;
    }

    try {
        const teachers = await loadTeachers();
        const selectedTeacher = teachers.find(
            teacher => String(teacher.teacher_id) === String(selectedTeacherId)
        );
        if (selectedTeacher) {
            await addTeacher(selectedTeacher, teacherCard);
        } else {
            teacherCard.textContent = "Teacher details could not be found.";
        }
    } catch (error) {
        console.error("Unable to load the teacher.", error);
        teacherCard.textContent = "Unable to load teacher details.";
    }
}

window.teacherPageReady = (async () => {
    await initialiseTeacherPage();

    const reviewForm = document.getElementById("review-form");
    const teacherReviewCard = document.querySelector(".teacher-review-card");
    if (
        typeof window.checkLoginStatus === "function"
        && reviewForm instanceof HTMLElement
        && teacherReviewCard instanceof HTMLElement
        && new URLSearchParams(window.location.search).get("teacher")
    ) {
        const status = await window.checkLoginStatus();
        const isSignedIn = status?.authenticated === true;
        reviewForm.hidden = !isSignedIn;
        teacherReviewCard.classList.toggle("is-signed-in", isSignedIn);
        teacherReviewCard.classList.toggle("is-signed-out", !isSignedIn);
    }
})();
