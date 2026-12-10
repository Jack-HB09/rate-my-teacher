CREATE TABLE teachers (
    teacher_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    subject INT NOT NULL,
    average_rating FLOAT DEFAULT 0.0,
    CONSTRAINT fk_teachers_user FOREIGN KEY (user_id) REFERENCES users(user_id)
);