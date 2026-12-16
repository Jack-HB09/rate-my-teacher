const review_container = document.getElementById("reviews-container")
const teacher_id = 
//import { addreview } from "./ratings"

async function loadreviews(limit=10, offset=0){
    // get data from reviews

    const responce = await fetch("scripts/php/get_reviews.php",{
        method: "GET",
        headers: { "Accept": "application/json" },
        body: JSON.stringify({teacher_id: document.getElementsByClassName("teacher-profile")[0].dataset.teacherId}),
        cache: "no-store",
    })
    const result = await readJsonResponse(responce)
    console.log(result)
}

loadreviews()