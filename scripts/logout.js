const messageContainer = document.getElementById("messages");
function showNotification(type, title, content, duration = 4000) {
    new MessageNotification({
        type,
        title,
        content,
        duration
    }, messageContainer).show();}


document.getElementById("account-logout").addEventListener("click", async event => {
    try{
        const response = await fetch("scripts/php/logout.php",{
            method: "get",
            headers: {
                "Accept": "application/json",
            },
            cache: "no-store"
        });
         const result = await readJsonResponse(response);
        const message = result.message;
        showNotification("success", "logged out", "You have been logged out successfully.", 500)
        setTimeout(() => {
            window.location.href = "index.html"; // Redirect to home page after login
        }, 500);
}catch (error) {
        console.error("Unable to sign out.", error);
    }

}
)