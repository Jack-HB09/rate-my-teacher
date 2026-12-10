
CREATE TABLE ratings (
    rating_id INT AUTO_INCREMENT PRIMARY KEY,
    review_id INT NOT NULL,
    rating_area INT NOT NULL,
    value INT NOT NULL,
    CONSTRAINT fk_ratings_review FOREIGN KEY (review_id) REFERENCES reviews(review_id)
);
