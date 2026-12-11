let ratingStarInstance = 0;

class RatingStars {
    constructor(container, value = 0, onChange = null) {
        if (!(container instanceof HTMLElement)) {
            throw new TypeError("A rating container element is required.");
        }

        this.container = container;
        this.value = value;
        this.onChange = typeof onChange === "function" ? onChange : null;
        this.interactive = false;
        this.root = null;
    }

    normalise(value) {
        const numericValue = Number(value);
        if (!Number.isFinite(numericValue)) {
            return 0;
        }

        return numericValue;
    }

    getValue() {
        return this.value;
    }

    setValue(value) {
        this.value = value;
        if (this.interactive) {
            this.value = this.value;
            this.container.dataset.rating = String(this.value);
        }
        this.update();
        if (this.onChange) {
            this.onChange(this.value);
        }
        return this.value;
    }

    createSvg() {
        const namespace = "http://www.w3.org/2000/svg";
        const instance = ++ratingStarInstance;
        const pathId = `rating-star-path-${instance}`;
        const maskId = `rating-star-mask-${instance}`;
        const svg = document.createElementNS(namespace, "svg");
        svg.setAttribute("viewBox", "0 0 300 50");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");

        const definitions = document.createElementNS(namespace, "defs");
        const path = document.createElementNS(namespace, "path");
        path.setAttribute("id", pathId);
        path.setAttribute(
            "d",
            "M30 3 35.29 17.72 50.92 18.21 38.56 30.56 42.94 42.8 30 34 17.06 42.8 21.44 30.56 9.08 18.21 24.71 17.72Z"
        );

        const mask = document.createElementNS(namespace, "mask");
        mask.setAttribute("id", maskId);
        mask.setAttribute("maskUnits", "userSpaceOnUse");
        mask.setAttribute("x", "0");
        mask.setAttribute("y", "0");
        mask.setAttribute("width", "300");
        mask.setAttribute("height", "50");

        const maskBackground = document.createElementNS(namespace, "rect");
        maskBackground.setAttribute("width", "300");
        maskBackground.setAttribute("height", "50");
        maskBackground.setAttribute("fill", "white");
        mask.append(maskBackground);

        for (let index = 0; index < 5; index += 1) {
            const star = document.createElementNS(namespace, "use");
            star.setAttribute("href", `#${pathId}`);
            star.setAttribute("transform", `translate(${index * 60} 0)`);
            star.setAttribute("fill", "black");
            mask.append(star);
        }

        definitions.append(path, mask);
        svg.append(definitions);

        const shape = document.createElementNS(namespace, "rect");
        shape.setAttribute("width", "300");
        shape.setAttribute("height", "50");
        shape.setAttribute("fill", "rgb(168, 169, 218)");
        shape.setAttribute("mask", `url(#${maskId})`);
        svg.append(shape);
        return svg;
    }

    render() {
        const root = document.createElement("div");
        root.className = "rating-stars-widget";

        const background = document.createElement("div");
        background.className = "rating-stars-background";
        const colour = document.createElement("div");
        colour.className = "rating-stars-colour";
        colour.style.width = `${(this.value)/5 * 100}%`;
        const svg = this.createSvg();
        svg.classList.add("rating-stars-shape");
        root.append(background, colour, svg);

        this.root = root;
        this.container.replaceChildren(root);
        this.update();
        return this;
    }

    inputreview() {
        this.interactive = true;
        this.value = Math.max(1, Math.min(5, Math.ceil(this.value)));
        this.container.classList.add("editable");
        this.container.dataset.rating = String(this.value);
        this.render();

        this.root.setAttribute("role", "slider");
        this.root.setAttribute("tabindex", "0");
        this.root.setAttribute("aria-label", "Choose a rating");
        this.root.setAttribute("aria-valuemin", "1");
        this.root.setAttribute("aria-valuemax", "5");
        this.root.classList.add("rating-stars-input");

        this.root.addEventListener("click", event => {
            const bounds = this.root.getBoundingClientRect();
            const position = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
            this.setValue(Math.max(1, Math.min(5, Math.ceil(position * 5))));
        });

        this.root.addEventListener("keydown", event => {
            let nextValue = this.value;
            if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                nextValue = Math.min(5, Math.floor(this.value) + 1);
            } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                nextValue = Math.max(1, Math.ceil(this.value) - 1);
            } else if (event.key === "Home") {
                nextValue = 1;
            } else if (event.key === "End") {
                nextValue = 5;
            } else {
                return;
            }

            event.preventDefault();
            this.setValue(nextValue);
        });

        this.update();
        return this;
    }

    update() {
        if (!this.root) {
            return;
        }

        const fill = this.root.querySelector(".rating-stars-colour");
        fill.style.width = `${this.value / 5 * 100}%`;

        if (this.interactive) {
            this.root.setAttribute("aria-valuenow", String(this.value));
            this.root.setAttribute("aria-valuetext", `${this.value} out of 5 stars`);
        } else {
            this.root.setAttribute("role", "img");
            this.root.setAttribute("aria-label", `${this.value} out of 5 stars`);
        }
    }
}

function inputreview(container, initialValue = 1, onChange = null) {
    const rating = new RatingStars(container, initialValue, value => {
        if (typeof onChange === "function") {
            onChange(value);
        }
    });
    return rating.inputreview();
}

window.RatingStars = RatingStars;
window.inputreview = inputreview;

document.querySelectorAll(".review-rating-stars").forEach(starsElement => {
    if (starsElement.dataset.ratingReady === "true") {
        return;
    }

    const explicitRating = starsElement.dataset.rating;
    const rating = explicitRating === undefined
        ? (starsElement.textContent.match(/★/g) || []).length
        : Number(explicitRating);
    starsElement.dataset.ratingReady = "true";
    const ratingWidget = new RatingStars(starsElement, rating);
    if (starsElement.classList.contains("editable")) {
        ratingWidget.inputreview();
    } else {
        ratingWidget.render();
    }
});

function addreview(teacher, date, subject, reviewtitle, reviewtext, ratings, container = null, teacherId = 1) {
    try {
        const reviewContainer = container instanceof HTMLElement
            ? container
            : document.getElementById("review-container")
                || document.querySelector(".reviews");
        
        if (!reviewContainer) {
            console.error("No review container found.");
            return null;
        }

        if (
            !teacher
            || !date
            || !subject
            || !reviewtitle
            || !reviewtext
            || !ratings
        ) {
            throw new TypeError("Review details and ratings are required.");
        }

        const escapeHtml = value => String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");

        const reviewElement = document.createElement("article");
        reviewElement.classList.add("review-card");

        const ratingCategories = [
            ["subjectknowledge", "Subject Knowledge"],
            ["communication", "Communication"],
            ["organisation", "Organisation"],
            ["supportiveness", "Supportiveness"],
            ["engagement", "Engagement"]
        ];
        const editableRatings = ratings.editable === true
            ? ratingCategories.map(([key]) => key)
            : Array.isArray(ratings.editable) ? ratings.editable : [];
        const teacherIdValue = encodeURIComponent(String(teacherId));
        const ratingsHTML = ratingCategories.map(([key, label]) => `
                <div class="rating">
                    <p class="review-rating-label">${escapeHtml(label)}</p>
                    <div class="review-rating-stars${editableRatings.includes(key) ? " editable" : ""}" data-rating="${Number(ratings[key]) || 0}"></div>
                </div>
            `).join("");

        reviewElement.innerHTML = `
    <a class="reviewed-teacher filterable" href="teachers.html?teacher=${teacherIdValue}">${escapeHtml(teacher)}</a>
    <div class="review-meta">
        <p class="updated-on">Updated on: ${escapeHtml(date)}</p>
        <h2 class="reviewed-subject filterable">${escapeHtml(subject)}</h2>
    </div>
    <h1 class="review-header">${escapeHtml(reviewtitle)}</h1>
    <p class="review">${escapeHtml(reviewtext)}</p>
    <div class="review-ratings-wrapper">
        <section class="review-rating">
            ${ratingsHTML}
        </section>
    </div>
    <p class="close-review"></p>
`;

        reviewContainer.appendChild(reviewElement);
        reviewElement.querySelectorAll(".review-rating-stars").forEach(starsElement => {
            const rating = new RatingStars(starsElement, starsElement.dataset.rating);
            if (starsElement.classList.contains("editable")) {
                rating.inputreview();
            } else {
                rating.render();
            }
        });
        console.log("Review added successfully");
        return reviewElement;
    } catch (err) {
        console.error("Error while adding review:", err);
        return null;
    }
}