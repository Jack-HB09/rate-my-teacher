(() => {
    "use strict";

    const demoMode = new URLSearchParams(window.location.search).get("demo") === "1";
    const usersUrl = "../scripts/php/admin/users.php";
    const sessionUrl = "../scripts/php/session.php";
    const statusElement = document.getElementById("admin-user-status");
    const contentElement = document.getElementById("admin-user-content");
    const tableBody = document.getElementById("admin-user-rows");
    const filterForm = document.getElementById("admin-user-filters");
    const clearButton = document.getElementById("admin-user-clear");
    const roleFilter = document.getElementById("admin-role-filter");
    const statusFilter = document.getElementById("admin-status-filter");
    const pageInfo = document.getElementById("admin-user-page-info");
    const previousButton = document.getElementById("admin-user-prev");
    const nextButton = document.getElementById("admin-user-next");

    if (
        !(statusElement instanceof HTMLElement)
        || !(contentElement instanceof HTMLElement)
        || !(tableBody instanceof HTMLTableSectionElement)
        || !(filterForm instanceof HTMLFormElement)
        || !(clearButton instanceof HTMLButtonElement)
        || !(roleFilter instanceof HTMLSelectElement)
        || !(statusFilter instanceof HTMLSelectElement)
        || !(pageInfo instanceof HTMLElement)
        || !(previousButton instanceof HTMLButtonElement)
        || !(nextButton instanceof HTMLButtonElement)
    ) {
        throw new Error("The administrator user controls were not found.");
    }

    let roles = {};
    let statuses = {};
    let users = [];
    let currentPage = 1;
    let currentFilters = {};
    let csrfToken = null;

    function getResponseMessage(result) {
        const message = result && result.message;
        return message && typeof message.body === "string"
            ? message.body
            : "The server returned an invalid response.";
    }

    async function readJsonResponse(response) {
        const result = await response.json();
        if (!result || typeof result !== "object" || Array.isArray(result)) {
            throw new TypeError("The server returned an invalid response.");
        }
        return result;
    }

    function setStatus(message, isError = false) {
        statusElement.textContent = message;
        statusElement.dataset.error = String(isError);
    }

    function populateFilterOptions() {
        roleFilter.replaceChildren();
        statusFilter.replaceChildren();

        const allRoles = document.createElement("option");
        allRoles.value = "";
        allRoles.textContent = "All roles";
        roleFilter.append(allRoles);

        Object.entries(roles)
            .sort(([left], [right]) => Number(left) - Number(right))
            .forEach(([id, role]) => {
                const option = document.createElement("option");
                option.value = id;
                option.textContent = role.name;
                roleFilter.append(option);
            });

        const allStatuses = document.createElement("option");
        allStatuses.value = "";
        allStatuses.textContent = "All statuses";
        statusFilter.append(allStatuses);

        Object.entries(statuses)
            .sort(([left], [right]) => Number(left) - Number(right))
            .forEach(([id, status]) => {
                const option = document.createElement("option");
                option.value = id;
                option.textContent = status;
                statusFilter.append(option);
            });
    }

    function getFilteredDemoUsers() {
        const username = currentFilters.username?.toLowerCase() ?? "";
        const role = currentFilters.role ?? "";
        const status = currentFilters.status ?? "";

        return users.filter(user =>
            (!username || user.username.toLowerCase().includes(username))
            && (!role || String(user.role) === role)
            && (!status || String(user.account_status) === status)
        );
    }

    function getDemoPage() {
        const pageSize = Number(currentFilters.page_size ?? 25);
        const filteredUsers = getFilteredDemoUsers();
        const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
        currentPage = Math.min(currentPage, totalPages);
        const offset = (currentPage - 1) * pageSize;
        return {
            users: filteredUsers.slice(offset, offset + pageSize),
            pagination: {
                page: currentPage,
                page_size: pageSize,
                total_records: filteredUsers.length,
                total_pages: totalPages
            }
        };
    }

    function makeRoleSelect(user) {
        const select = document.createElement("select");
        select.className = "admin-role-select";
        select.setAttribute("aria-label", `Role for ${user.username}`);

        Object.entries(roles)
            .sort(([left], [right]) => Number(left) - Number(right))
            .forEach(([id, role]) => {
                const option = document.createElement("option");
                option.value = id;
                option.textContent = role.name;
                option.selected = Number(id) === user.role;
                select.append(option);
            });

        select.addEventListener("change", async () => {
            const requestedRole = Number(select.value);
            if (!window.confirm(`Change ${user.username}'s role to ${roles[select.value].name}?`)) {
                select.value = String(user.role);
                return;
            }

            await performAction({
                action: "change_role",
                target_id: user.id,
                role: requestedRole
            });
        });

        return select;
    }

    function makeStatusBadge(status) {
        const badge = document.createElement("span");
        badge.className = `admin-status-badge admin-status-${status}`;
        badge.textContent = statuses[String(status)] ?? "unknown";
        return badge;
    }

    function makeActionButton(label, action, disabled, user) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.disabled = disabled;
        button.dataset.action = action;
        button.addEventListener("click", async () => {
            const confirmation = window.confirm(`${label} ${user.username}?`);
            if (!confirmation) {
                return;
            }

            const reason = window.prompt("Reason (optional)", "");
            if (reason === null) {
                return;
            }

            await performAction({
                action,
                target_id: user.id,
                reason
            });
        });
        return button;
    }

    function renderUsers(records) {
        tableBody.replaceChildren();

        if (records.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.textContent = "No users found.";
            row.append(cell);
            tableBody.append(row);
            return;
        }

        records.forEach(user => {
            const row = document.createElement("tr");

            const usernameCell = document.createElement("td");
            usernameCell.textContent = user.username;
            const emailCell = document.createElement("td");
            emailCell.textContent = user.email;
            const roleCell = document.createElement("td");
            roleCell.append(makeRoleSelect(user));
            const statusCell = document.createElement("td");
            statusCell.append(makeStatusBadge(user.account_status));
            const actionCell = document.createElement("td");
            actionCell.className = "admin-user-actions";
            actionCell.append(
                makeActionButton(
                    "Suspend",
                    "suspend",
                    user.account_status !== 1,
                    user
                ),
                makeActionButton(
                    "Ban",
                    "ban",
                    user.account_status === 3,
                    user
                ),
                makeActionButton(
                    "Reactivate",
                    "reactivate",
                    user.account_status === 1,
                    user
                )
            );

            row.append(usernameCell, emailCell, roleCell, statusCell, actionCell);
            tableBody.append(row);
        });
    }

    function renderPagination(pagination) {
        currentPage = pagination.page;
        pageInfo.textContent =
            `Page ${pagination.page} of ${pagination.total_pages} `
            + `(${pagination.total_records} users)`;
        previousButton.disabled = currentPage <= 1;
        nextButton.disabled = currentPage >= pagination.total_pages;
    }

    async function loadCsrfToken() {
        if (csrfToken) {
            return csrfToken;
        }

        const response = await fetch(sessionUrl, {
            headers: { Accept: "application/json" },
            cache: "no-store",
            credentials: "same-origin"
        });
        const result = await readJsonResponse(response);
        const token = result.data && result.data.csrf_token;

        if (!response.ok || typeof token !== "string") {
            throw new Error(getResponseMessage(result));
        }

        csrfToken = token;
        return csrfToken;
    }

    async function performAction(payload) {
        setStatus("Saving user change...");

        try {
            if (demoMode) {
                const user = users.find(item => item.id === payload.target_id);
                if (!user) {
                    throw new Error("The demo user was not found.");
                }

                if (payload.action === "change_role") {
                    user.role = payload.role;
                    user.role_name = roles[String(payload.role)].name;
                } else {
                    const statusByAction = {
                        suspend: 2,
                        ban: 3,
                        reactivate: 1
                    };
                    user.account_status = statusByAction[payload.action];
                    user.status_name = statuses[String(user.account_status)];
                }

                const page = getDemoPage();
                renderUsers(page.users);
                renderPagination(page.pagination);
                setStatus("Demo user change saved.");
                return;
            }

            const token = await loadCsrfToken();
            const response = await fetch(usersUrl, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    "X-CSRF-Token": token
                },
                credentials: "same-origin",
                cache: "no-store",
                body: JSON.stringify(payload)
            });
            const result = await readJsonResponse(response);

            if (!response.ok || result.message?.success !== true) {
                throw new Error(getResponseMessage(result));
            }

            setStatus("User updated.");
            await loadUsersPage(currentPage);
        } catch (error) {
            console.error("Unable to update user.", error);
            setStatus(
                error instanceof Error ? error.message : "The user could not be updated.",
                true
            );
        }
    }

    async function loadUsersPage(page = 1) {
        currentPage = page;
        setStatus("Loading users...");

        try {
            if (demoMode) {
                const fixture = window.ADMIN_DEMO_DATA;
                roles = fixture.roles;
                statuses = fixture.statuses;
                users = fixture.users;
                populateFilterOptions();
                const demoPage = getDemoPage();
                renderUsers(demoPage.users);
                renderPagination(demoPage.pagination);
                contentElement.hidden = false;
                setStatus("Showing test data.");
                return;
            }

            const parameters = new URLSearchParams(currentFilters);
            parameters.set("page", String(page));
            const response = await fetch(`${usersUrl}?${parameters.toString()}`, {
                headers: { Accept: "application/json" },
                credentials: "same-origin",
                cache: "no-store"
            });
            const result = await readJsonResponse(response);

            if (response.status === 401) {
                setStatus("You must be signed in to manage users.", true);
                contentElement.hidden = true;
                return;
            }
            if (response.status === 403) {
                setStatus("Access denied.", true);
                contentElement.hidden = true;
                return;
            }
            if (!response.ok || result.message?.success !== true) {
                throw new Error(getResponseMessage(result));
            }

            const data = result.data;
            roles = data.roles;
            statuses = data.statuses;
            users = data.users;
            populateFilterOptions();
            renderUsers(users);
            renderPagination(data.pagination);
            contentElement.hidden = false;
            setStatus("");
        } catch (error) {
            console.error("Unable to load users.", error);
            setStatus(
                error instanceof Error ? error.message : "Users could not be loaded.",
                true
            );
            contentElement.hidden = true;
        }
    }

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        const formData = new FormData(filterForm);
        currentFilters = {};

        for (const [key, value] of formData.entries()) {
            if (value !== "") {
                currentFilters[key] = value;
            }
        }
        loadUsersPage(1);
    });

    clearButton.addEventListener("click", () => {
        filterForm.reset();
        currentFilters = {};
        loadUsersPage(1);
    });

    previousButton.addEventListener("click", () => {
        if (currentPage > 1) {
            loadUsersPage(currentPage - 1);
        }
    });

    nextButton.addEventListener("click", () => {
        loadUsersPage(currentPage + 1);
    });

    loadUsersPage();
})();
