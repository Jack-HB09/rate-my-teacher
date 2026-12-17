(() => {
    "use strict";

    const demoMode = new URLSearchParams(window.location.search).get("demo") === "1";
    const logsUrl = "../scripts/php/admin/activity-logs.php";
    const statusElement = document.getElementById("admin-log-status");
    const contentElement = document.getElementById("admin-log-content");
    const tableBody = document.getElementById("admin-log-rows");
    const filterForm = document.getElementById("admin-log-filters");
    const clearButton = document.getElementById("admin-log-clear");
    const pageInfo = document.getElementById("admin-log-page-info");
    const previousButton = document.getElementById("admin-log-prev");
    const nextButton = document.getElementById("admin-log-next");

    if (
        !(statusElement instanceof HTMLElement)
        || !(contentElement instanceof HTMLElement)
        || !(tableBody instanceof HTMLTableSectionElement)
        || !(filterForm instanceof HTMLFormElement)
        || !(clearButton instanceof HTMLButtonElement)
        || !(pageInfo instanceof HTMLElement)
        || !(previousButton instanceof HTMLButtonElement)
        || !(nextButton instanceof HTMLButtonElement)
    ) {
        throw new Error("The administrator log controls were not found.");
    }

    let records = [];
    let currentPage = 1;
    let currentFilters = {};

    function getResponseMessage(result) {
        const message = result && result.message;
        return message && typeof message.body === "string"
            ? message.body
            : "The server returned an invalid response.";
    }

    function formatDisplayDate(dateText) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
            return dateText || "Unknown";
        }

        const [year, month, day] = dateText.split("-");
        return `${day}/${month}/${year}`;
    }

    function setStatus(message, isError = false) {
        statusElement.textContent = message;
        statusElement.dataset.error = String(isError);
    }

    function getDemoPage() {
        const username = currentFilters.username?.toLowerCase() ?? "";
        const event = currentFilters.event ?? "";
        const from = currentFilters.from ?? "";
        const to = currentFilters.to ?? "";
        const pageSize = Number(currentFilters.page_size ?? 50);

        const filtered = records.filter(record =>
            (!username || record.username.toLowerCase().includes(username))
            && (!event || String(record.event_id) === event)
            && (!from || record.date >= from)
            && (!to || record.date <= to)
        );
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
        currentPage = Math.min(currentPage, totalPages);
        const offset = (currentPage - 1) * pageSize;

        return {
            records: filtered.slice(offset, offset + pageSize),
            pagination: {
                page: currentPage,
                page_size: pageSize,
                total_records: filtered.length,
                total_pages: totalPages
            }
        };
    }

    function renderRecords(logRecords) {
        tableBody.replaceChildren();

        if (logRecords.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 6;
            cell.textContent = "No activity records found.";
            row.append(cell);
            tableBody.append(row);
            return;
        }

        logRecords.forEach(record => {
            const row = document.createElement("tr");
            [
                record.id,
                record.username,
                record.event,
                record.specific_event,
                formatDisplayDate(record.date),
                record.time
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = String(value);
                row.append(cell);
            });
            tableBody.append(row);
        });
    }

    function renderPagination(pagination) {
        currentPage = pagination.page;
        pageInfo.textContent =
            `Page ${pagination.page} of ${pagination.total_pages} `
            + `(${pagination.total_records} records)`;
        previousButton.disabled = currentPage <= 1;
        nextButton.disabled = currentPage >= pagination.total_pages;
    }

    async function loadActivityLogs(page = 1) {
        currentPage = page;
        setStatus("Loading activity logs...");

        try {
            if (demoMode) {
                records = window.ADMIN_DEMO_DATA.logs;
                const demoPage = getDemoPage();
                renderRecords(demoPage.records);
                renderPagination(demoPage.pagination);
                contentElement.hidden = false;
                setStatus("Showing test data.");
                return;
            }

            const parameters = new URLSearchParams(currentFilters);
            parameters.set("page", String(page));
            const response = await fetch(`${logsUrl}?${parameters.toString()}`, {
                headers: { Accept: "application/json" },
                credentials: "same-origin",
                cache: "no-store"
            });
            const result = await response.json();

            if (response.status === 401) {
                setStatus("You must be signed in to view activity logs.", true);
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

            renderRecords(result.data.records);
            renderPagination(result.data.pagination);
            contentElement.hidden = false;
            setStatus("");
        } catch (error) {
            console.error("Unable to load activity logs.", error);
            setStatus(
                error instanceof Error ? error.message : "Activity logs could not be loaded.",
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
        loadActivityLogs(1);
    });

    clearButton.addEventListener("click", () => {
        filterForm.reset();
        currentFilters = {};
        loadActivityLogs(1);
    });

    previousButton.addEventListener("click", () => {
        if (currentPage > 1) {
            loadActivityLogs(currentPage - 1);
        }
    });

    nextButton.addEventListener("click", () => {
        loadActivityLogs(currentPage + 1);
    });

    loadActivityLogs();
})();
