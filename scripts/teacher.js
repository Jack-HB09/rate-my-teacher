const teachers = [
    {
        id: "1",
        name: "Regan Smith",
        subject: 9,
        description: "A supportive teacher who makes lessons clear, engaging, and useful.",
        ratings: {
            subjectKnowledge: 3.76,
            communication: 5,
            organisation: 5,
            supportiveness: 5,
            engagement: 0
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

    const teacherId = teacherData?.id;
    const hasValidTeacherId = typeof teacherId === "string"
        ? teacherId.trim() !== ""
        : Number.isInteger(teacherId);

    if (
        !teacherData
        || typeof teacherData.name !== "string"
        || !hasValidTeacherId
        || !Number.isInteger(teacherData.subject)
        || typeof teacherData.description !== "string"
        || !teacherData.ratings
        || typeof teacherData.ratings !== "object"
    ) {
        throw new TypeError("Teacher data must include an ID, name, subject, description, and ratings.");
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

    const name = document.createElement("h1");
    name.className = "teacher-profile-name";
    name.textContent = teacherData.name;

    const subject = document.createElement("p");
    subject.className = "teacher-profile-subject";
    try {
        const subjects = await loadSubjects();
        subject.textContent = getSubjectName(teacherData.subject, subjects);
    } catch (error) {
        console.error("Unable to load the teacher subject.", error);
        subject.textContent = "Unknown subject";
    }
    const description = document.createElement("p");
    description.className = "teacher-profile-description";
    description.textContent = teacherData.description;

    introduction.append(name, subject, description);
    heading.append(introduction);
    profile.append(hiddenId, heading);

    const ratings = document.createElement("div");
    ratings.className = "teacher-profile-ratings";
    ratings.setAttribute("aria-label", "Teacher ratings");

    teacherRatingCategories.forEach(([key, label]) => {
        const numericRating = Number(teacherData.ratings[key] ?? 0);
        const score = Number.isFinite(numericRating)
            ? numericRating
            : 0;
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
