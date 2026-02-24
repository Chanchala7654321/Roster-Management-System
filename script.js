// Protect page access
if (!localStorage.getItem("currentUser")) {
    window.location.href = "auth.html";
}

function readJson(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch (error) {
        return fallback;
    }
}

function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

const STORAGE_KEYS = {
    duties: "rms_duties",
    users: "rms_users",
    requests: "rms_requests"
};

const currentUser = readJson("currentUser", null);
const userRole = String(currentUser?.role || "user").toLowerCase();

let duties = [];
let users = [];
let requests = [];
let editingDutyId = null;
let editingUserId = null;

let barChartInstance = null;
let doughnutChartInstance = null;
let userViewStatusChartInstance = null;
let userViewPieChartInstance = null;

function checkPermissions() {
    const restrictedElements = document.querySelectorAll(".admin-only");
    restrictedElements.forEach((element) => {
        if (userRole === "admin") {
            element.classList.remove("is-hidden");
        } else {
            element.classList.add("is-hidden");
        }
    });
}

function seedStorageFromDomIfMissing() {
    if (!localStorage.getItem(STORAGE_KEYS.duties)) {
        const dutyRows = document.querySelectorAll("#duties-section .duties-table tbody tr");
        const seededDuties = Array.from(dutyRows).map((row, index) => {
            const cells = row.querySelectorAll("td");
            const statusText = cells[7]?.textContent?.trim() || "Pending";
            return {
                id: Number(cells[1]?.textContent?.trim()) || index + 1,
                name: cells[2]?.textContent?.trim() || "",
                desc: cells[3]?.textContent?.trim() || "",
                assign: cells[4]?.textContent?.trim() || "",
                addedBy: cells[5]?.textContent?.trim() || "System",
                date: cells[6]?.textContent?.trim() || "",
                status: statusText.toLowerCase()
            };
        });
        writeJson(STORAGE_KEYS.duties, seededDuties);
    }

    if (!localStorage.getItem(STORAGE_KEYS.users)) {
        const userRows = document.querySelectorAll("#user-section .user-table tbody tr");
        const seededUsers = Array.from(userRows).map((row, index) => {
            const cells = row.querySelectorAll("td");
            return {
                id: Number(cells[0]?.textContent?.trim()) || index + 1,
                name: cells[1]?.textContent?.trim() || "",
                email: cells[2]?.textContent?.trim() || "",
                role: cells[3]?.textContent?.trim() || "User",
                status: cells[4]?.textContent?.trim() || "Active"
            };
        });
        writeJson(STORAGE_KEYS.users, seededUsers);
    }

    if (!localStorage.getItem(STORAGE_KEYS.requests)) {
        const requestRows = document.querySelectorAll("#requestTable tbody tr");
        const seededRequests = Array.from(requestRows).map((row, index) => {
            const cells = row.querySelectorAll("td");
            return {
                id: Number(cells[0]?.textContent?.trim()) || index + 1,
                user: cells[1]?.textContent?.trim() || "",
                duty: cells[2]?.textContent?.trim() || "",
                type: cells[3]?.textContent?.trim() || "Skip",
                reason: cells[4]?.textContent?.trim() || "",
                date: cells[5]?.textContent?.trim() || "",
                status: cells[6]?.textContent?.trim() || "Pending"
            };
        });
        writeJson(STORAGE_KEYS.requests, seededRequests);
    }
}

function loadState() {
    duties = readJson(STORAGE_KEYS.duties, []);
    users = readJson(STORAGE_KEYS.users, []);
    requests = readJson(STORAGE_KEYS.requests, []);
}

function saveState() {
    writeJson(STORAGE_KEYS.duties, duties);
    writeJson(STORAGE_KEYS.users, users);
    writeJson(STORAGE_KEYS.requests, requests);
}

function nextId(items) {
    return items.length ? Math.max(...items.map((item) => Number(item.id) || 0)) + 1 : 1;
}

function renderDuties() {
    const tbody = document.querySelector("#duties-section .duties-table tbody");
    if (!tbody) return;

    tbody.innerHTML = duties
        .map((duty) => {
            const status = String(duty.status || "pending").toLowerCase();
            const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
            const actionsHtml = userRole === "admin"
                ? `
                    <div class="duty-action-dropdown" data-duty-id="${duty.id}">
                        <button type="button" class="duty-action-btn">Actions</button>
                        <div class="duty-action-menu">
                            <button type="button" class="duty-menu-item" data-action="edit">Update</button>
                            <button type="button" class="duty-menu-item" data-action="delete">Delete</button>
                        </div>
                    </div>
                `
                : `<span class="sub-text">No Actions</span>`;
            return `
                <tr data-duty-id="${duty.id}">
                    <td><input type="checkbox" class="duty-checkbox"></td>
                    <td>${duty.id}</td>
                    <td><strong>${duty.name}</strong></td>
                    <td>${duty.desc}</td>
                    <td>${duty.assign}</td>
                    <td>${duty.addedBy || "System"}</td>
                    <td>${duty.date}</td>
                    <td><span class="status ${status}">${statusLabel}</span></td>
                    <td>${actionsHtml}</td>
                </tr>
            `;
        })
        .join("");

    updateDutySummary();
    checkPermissions();
}

function renderUsers() {
    const tbody = document.querySelector("#user-section .user-table tbody");
    if (!tbody) return;

    tbody.innerHTML = users
        .map((user) => {
            const statusClass = String(user.status || "Active").toLowerCase();
            const adminActions = `
                <i class="fa-regular fa-eye view-icon" title="View"></i>
                <i class="fa-regular fa-pen-to-square edit-icon" title="Edit"></i>
                <i class="fa-regular fa-trash-can delete-icon" title="Delete"></i>
            `;
            const userActions = `<i class="fa-regular fa-eye view-icon" title="View"></i>`;
            return `
                <tr data-user-id="${user.id}">
                    <td>${user.id}</td>
                    <td class="user-name">${user.name}</td>
                    <td>${user.email}</td>
                    <td><span class="badge-role">${user.role}</span></td>
                    <td><span class="badge-status ${statusClass}">${user.status}</span></td>
                    <td class="actions">
                        ${userRole === "admin" ? adminActions : userActions}
                    </td>
                </tr>
            `;
        })
        .join("");

    checkPermissions();
}

function renderRequests() {
    const tbody = document.querySelector("#requestTable tbody");
    if (!tbody) return;

    tbody.innerHTML = requests
        .map((req) => {
            const typeClass = String(req.type || "Skip").toLowerCase();
            const statusClass = String(req.status || "Pending").toLowerCase();
            const statusValue = req.status || "Pending";
            const statusHtml = userRole === "admin"
                ? `
                    <select class="request-status-select" data-request-id="${req.id}">
                        <option value="Pending" ${statusValue === "Pending" ? "selected" : ""}>Pending</option>
                        <option value="Approved" ${statusValue === "Approved" ? "selected" : ""}>Approve</option>
                        <option value="Rejected" ${statusValue === "Rejected" ? "selected" : ""}>Reject</option>
                    </select>
                `
                : `<span class="badge-status ${statusClass}">${statusValue}</span>`;
            return `
                <tr data-request-id="${req.id}">
                    <td>${req.id}</td>
                    <td>${req.user}</td>
                    <td>${req.duty}</td>
                    <td><span class="badge-type ${typeClass}">${req.type}</span></td>
                    <td>${req.reason}</td>
                    <td>${req.date}</td>
                    <td>${statusHtml}</td>
                </tr>
            `;
        })
        .join("");
}

function updateDutySummary() {
    const totalCount = document.querySelector("#duties-section .blue-text");
    const completedCount = document.querySelector("#duties-section .green-text");
    const pendingCount = document.querySelector("#duties-section .red-text");
    const skippedCount = document.querySelector("#duties-section .yellow-text");

    if (!totalCount || !completedCount || !pendingCount || !skippedCount) return;

    const completed = duties.filter((d) => String(d.status).toLowerCase() === "completed").length;
    const pending = duties.filter((d) => String(d.status).toLowerCase() === "pending").length;
    const skipped = duties.filter((d) => String(d.status).toLowerCase() === "skipped").length;

    totalCount.textContent = String(duties.length);
    completedCount.textContent = String(completed);
    pendingCount.textContent = String(pending);
    skippedCount.textContent = String(skipped);
}

function initDashboard() {
    const dashTitle = document.getElementById("dash-title");
    const statCompleted = document.getElementById("stat-completed");
    const statPending = document.getElementById("stat-pending");
    const statSkipped = document.getElementById("stat-skipped");
    const statTotal = document.getElementById("stat-total");

    if (!dashTitle || !statCompleted || !statPending || !statSkipped || !statTotal) return;

    const isAdmin = userRole === "admin";
    dashTitle.innerText = isAdmin ? "Admin Dashboard" : "My Dashboard";

    const visibleDuties = isAdmin
        ? duties
        : duties.filter((duty) => String(duty.assign).toLowerCase() === String(currentUser?.username || "").toLowerCase());

    const stats = {
        completed: visibleDuties.filter((d) => String(d.status).toLowerCase() === "completed").length,
        pending: visibleDuties.filter((d) => String(d.status).toLowerCase() === "pending").length,
        skipped: visibleDuties.filter((d) => String(d.status).toLowerCase() === "skipped").length,
        total: visibleDuties.length
    };

    statCompleted.textContent = String(stats.completed);
    statPending.textContent = String(stats.pending);
    statSkipped.textContent = String(stats.skipped);
    statTotal.textContent = String(stats.total);

    renderCharts(stats, isAdmin ? duties : visibleDuties, isAdmin);
}

function renderCharts(stats, chartDuties, isAdmin) {
    const barCanvas = document.getElementById("barchart");
    const doughnutCanvas = document.getElementById("doughnut");

    if (typeof Chart === "undefined") return;

    if (doughnutCanvas) {
        if (doughnutChartInstance) doughnutChartInstance.destroy();

        doughnutChartInstance = new Chart(doughnutCanvas, {
            type: "doughnut",
            data: {
                labels: ["Completed", "Pending", "Skipped"],
                datasets: [
                    {
                        data: [stats.completed, stats.pending, stats.skipped],
                        backgroundColor: ["#5eb6ff", "#e85d85", "#f2a546"],
                        borderWidth: 0
                    }
                ]
            },
            options: {
                plugins: {
                    legend: {
                        position: "top",
                        labels: { color: "#dbeafe" }
                    }
                }
            }
        });
    }

    if (barCanvas) {
        if (barChartInstance) barChartInstance.destroy();

        let labels = ["No Data"];
        let data = [0];

        if (isAdmin) {
            const userCounts = {};
            chartDuties.forEach((duty) => {
                const assignee = duty.assign || "Unassigned";
                userCounts[assignee] = (userCounts[assignee] || 0) + 1;
            });

            if (Object.keys(userCounts).length) {
                labels = Object.keys(userCounts);
                data = Object.values(userCounts);
            }
        } else {
            labels = ["Completed", "Pending", "Skipped"];
            data = [stats.completed, stats.pending, stats.skipped];
        }

        barChartInstance = new Chart(barCanvas, {
            type: "bar",
            data: {
                labels,
                datasets: [
                    {
                        label: isAdmin ? "Duties Assigned" : "My Duty Status",
                        data,
                        backgroundColor: "#3f86ba"
                    }
                ]
            },
            options: {
                plugins: {
                    legend: {
                        labels: { color: "#dbeafe" }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: "#c7d2fe" },
                        grid: { color: "rgba(199, 210, 254, 0.12)" }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: { color: "#c7d2fe" },
                        grid: { color: "rgba(199, 210, 254, 0.12)" }
                    }
                }
            }
        });
    }
}

function openDutyModalForCreate() {
    const modal = document.getElementById("dutyModal");
    const title = modal?.querySelector("h2");
    if (!modal) return;

    editingDutyId = null;
    if (title) title.textContent = "Add Duty";

    document.getElementById("dutyName").value = "";
    document.getElementById("dutyDesc").value = "";
    document.getElementById("dutyUser").value = "";
    document.getElementById("dutyDate").value = "";
    document.getElementById("dutyStatus").value = "pending";

    modal.style.display = "flex";
}

function openDutyModalForEdit(dutyId) {
    const duty = duties.find((d) => Number(d.id) === Number(dutyId));
    const modal = document.getElementById("dutyModal");
    const title = modal?.querySelector("h2");
    if (!duty || !modal) return;

    editingDutyId = duty.id;
    if (title) title.textContent = "Edit Duty";

    document.getElementById("dutyName").value = duty.name;
    document.getElementById("dutyDesc").value = duty.desc;
    document.getElementById("dutyUser").value = duty.assign;
    document.getElementById("dutyDate").value = duty.date;
    document.getElementById("dutyStatus").value = String(duty.status).toLowerCase();

    modal.style.display = "flex";
}

function closeDutyModal() {
    const modal = document.getElementById("dutyModal");
    if (modal) modal.style.display = "none";
}

function openAssignModal() {
    const modal = document.getElementById("assign-modal");
    if (modal) modal.style.display = "flex";
}

function closeAssignModal() {
    const modal = document.getElementById("assign-modal");
    if (modal) modal.style.display = "none";
}

function openUserModal() {
    const modal = document.getElementById("user-modal");
    const title = modal?.querySelector("h3");
    if (title) title.textContent = editingUserId ? "Edit User" : "Add User";
    if (modal) modal.style.display = "flex";
}

function closeUserModal() {
    const modal = document.getElementById("user-modal");
    editingUserId = null;
    const form = document.getElementById("add-user-form");
    if (form) form.reset();
    if (modal) modal.style.display = "none";
}

function openUserViewModal(userId) {
    const user = users.find((item) => Number(item.id) === Number(userId));
    const modal = document.getElementById("user-view-modal");
    if (!user || !modal) return;

    const userDuties = duties.filter(
        (duty) => String(duty.assign).toLowerCase() === String(user.name).toLowerCase()
    );

    const completed = userDuties.filter((d) => String(d.status).toLowerCase() === "completed").length;
    const pending = userDuties.filter((d) => String(d.status).toLowerCase() === "pending").length;
    const skipped = userDuties.filter((d) => String(d.status).toLowerCase() === "skipped").length;

    const userIdEl = document.getElementById("view-user-id");
    const userNameEl = document.getElementById("view-user-name");
    const userEmailEl = document.getElementById("view-user-email");
    const userRoleEl = document.getElementById("view-user-role");
    const userStatusEl = document.getElementById("view-user-status");

    if (userIdEl) userIdEl.textContent = String(user.id);
    if (userNameEl) userNameEl.textContent = user.name;
    if (userEmailEl) userEmailEl.textContent = user.email;
    if (userRoleEl) userRoleEl.textContent = user.role;
    if (userStatusEl) {
        userStatusEl.textContent = user.status;
        userStatusEl.className = `badge-status ${String(user.status).toLowerCase()}`;
    }
    document.getElementById("view-user-dashboard").textContent =
        `Total: ${userDuties.length} | Completed: ${completed} | Pending: ${pending} | Skipped: ${skipped}`;

    renderUserViewChart({
        completed,
        pending,
        skipped
    });

    modal.style.display = "flex";
}

function closeUserViewModal() {
    const modal = document.getElementById("user-view-modal");
    if (userViewStatusChartInstance) {
        userViewStatusChartInstance.destroy();
        userViewStatusChartInstance = null;
    }
    if (userViewPieChartInstance) {
        userViewPieChartInstance.destroy();
        userViewPieChartInstance = null;
    }
    if (modal) modal.style.display = "none";
}

function renderUserViewChart(stats) {
    const statusCanvas = document.getElementById("view-user-chart-status");
    const pieCanvas = document.getElementById("view-user-chart-pie");
    if (!statusCanvas || !pieCanvas || typeof Chart === "undefined") return;

    if (userViewStatusChartInstance) {
        userViewStatusChartInstance.destroy();
    }
    if (userViewPieChartInstance) {
        userViewPieChartInstance.destroy();
    }

    userViewStatusChartInstance = new Chart(statusCanvas, {
        type: "bar",
        data: {
            labels: ["Completed", "Pending", "Skipped"],
            datasets: [
                {
                    label: "My Duty Status",
                    data: [stats.completed, stats.pending, stats.skipped],
                    backgroundColor: "#2563eb"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });

    userViewPieChartInstance = new Chart(pieCanvas, {
        type: "doughnut",
        data: {
            labels: ["Completed", "Pending", "Skipped"],
            datasets: [
                {
                    data: [stats.completed, stats.pending, stats.skipped],
                    backgroundColor: ["#16a34a", "#dc2626", "#d97706"],
                    borderWidth: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "top"
                }
            }
        }
    });
}

function openRequestModal() {
    const modal = document.getElementById("request-modal");
    if (modal) modal.style.display = "flex";
}

function closeRequestModal() {
    const modal = document.getElementById("request-modal");
    const form = document.getElementById("submit-request-form");
    const swapUserGroup = document.getElementById("swap-user-group");

    if (modal) modal.style.display = "none";
    if (form) form.reset();
    if (swapUserGroup) swapUserGroup.style.display = "none";
}

function toggleSwapField() {
    const type = document.getElementById("request-type")?.value;
    const swapGroup = document.getElementById("swap-user-group");
    if (swapGroup) swapGroup.style.display = type === "Swap" ? "block" : "none";
}

function populateAssignDutyOptions() {
    const dutySelect = document.getElementById("assign-duty-select");
    if (!dutySelect) return;

    const currentValue = dutySelect.value;
    const dutyOptions = duties.length ? duties.map((duty) => duty.name) : [
        "Cleaning",
        "Cooking",
        "Laundry",
        "Gardening"
    ];

    dutySelect.innerHTML = '<option value="">Choose a duty</option>';
    dutyOptions.forEach((name) => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        dutySelect.appendChild(option);
    });

    if (currentValue && dutyOptions.includes(currentValue)) {
        dutySelect.value = currentValue;
    }
}

function setupLogout() {
    document.querySelectorAll(".logout-btn").forEach((button) => {
        button.addEventListener("click", () => {
            localStorage.removeItem("currentUser");
            window.location.href = "auth.html";
        });
    });
}

function setupMobileNav() {
    const hamburger = document.getElementById("hamburger");
    const navLinks = document.getElementById("nav-links");
    if (!hamburger || !navLinks) return;

    hamburger.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });

    navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => navLinks.classList.remove("active"));
    });
}

function setupDutiesEvents() {
    const addBtn = document.querySelector("#duties-section .add-btn");
    const assignBtn = document.querySelector("#duties-section .assign-btn");
    const cancelBtn = document.getElementById("cancelBtn");
    const saveBtn = document.getElementById("saveDutyBtn");
    const addDutyForm = document.getElementById("add-duty-form");
    const dutyTbody = document.querySelector("#duties-section .duties-table tbody");

    if (addBtn) addBtn.addEventListener("click", openDutyModalForCreate);
    if (assignBtn) {
        assignBtn.addEventListener("click", () => {
            populateAssignDutyOptions();
            openAssignModal();
        });
    }
    if (cancelBtn) cancelBtn.addEventListener("click", closeDutyModal);

    if (addDutyForm && saveBtn) {
        addDutyForm.addEventListener("submit", (e) => {
            e.preventDefault();

            if (!addDutyForm.checkValidity()) {
                addDutyForm.reportValidity();
                return;
            }

            const name = document.getElementById("dutyName")?.value.trim();
            const desc = document.getElementById("dutyDesc")?.value.trim();
            const assign = document.getElementById("dutyUser")?.value.trim();
            const date = document.getElementById("dutyDate")?.value;
            const status = document.getElementById("dutyStatus")?.value || "pending";
            const addedBy = currentUser?.username || currentUser?.email || "System";

            if (editingDutyId !== null) {
                duties = duties.map((duty) => {
                    if (Number(duty.id) !== Number(editingDutyId)) return duty;
                    return { ...duty, name, desc, assign, date, status, addedBy };
                });
            } else {
                duties.push({
                    id: nextId(duties),
                    name,
                    desc,
                    assign,
                    addedBy,
                    date,
                    status
                });
            }

            saveState();
            renderDuties();
            populateAssignDutyOptions();
            initDashboard();
            closeDutyModal();
        });
    }

    if (dutyTbody) {
        dutyTbody.addEventListener("click", (e) => {
            const toggleBtn = e.target.closest(".duty-action-btn");
            if (toggleBtn) {
                const dropdown = toggleBtn.closest(".duty-action-dropdown");
                if (!dropdown) return;
                dropdown.classList.toggle("open");
                return;
            }

            const item = e.target.closest(".duty-menu-item");
            if (!item) return;

            const dropdown = item.closest(".duty-action-dropdown");
            const dutyId = Number(dropdown?.dataset.dutyId);
            const action = item.dataset.action;

            if (action === "edit") {
                openDutyModalForEdit(dutyId);
            } else if (action === "delete") {
                duties = duties.filter((duty) => Number(duty.id) !== dutyId);
                saveState();
                renderDuties();
                initDashboard();
            }
        });
    }

    const assignForm = document.getElementById("assign-duty-form");
    if (assignForm) {
        assignForm.addEventListener("submit", function (e) {
            e.preventDefault();

            if (!assignForm.checkValidity()) {
                assignForm.reportValidity();
                return;
            }

            const name = document.getElementById("assign-duty-select")?.value;
            const assign = document.getElementById("assign-user-select")?.value;
            const date = document.getElementById("assign-duty-date")?.value;

            duties.push({
                id: nextId(duties),
                name,
                desc: "Assigned Task",
                assign,
                addedBy: currentUser?.username || currentUser?.email || "System",
                date,
                status: "pending"
            });

            saveState();
            renderDuties();
            populateAssignDutyOptions();
            initDashboard();
            closeAssignModal();
            this.reset();
        });
    }
}

function setupUsersEvents() {
    const addUserBtn = document.querySelector("#user-section .add-user-btn");
    const addUserForm = document.getElementById("add-user-form");
    const usersTbody = document.querySelector("#user-section .user-table tbody");

    if (addUserBtn) {
        addUserBtn.addEventListener("click", () => {
            editingUserId = null;
            openUserModal();
        });
    }

    if (addUserForm) {
        addUserForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const name = document.getElementById("new-user-name")?.value.trim();
            const email = document.getElementById("new-user-email")?.value.trim();
            const role = document.getElementById("new-user-role")?.value || "User";

            if (!name || !email) {
                alert("Please fill all user fields");
                return;
            }

            if (editingUserId !== null) {
                users = users.map((user) => {
                    if (Number(user.id) !== Number(editingUserId)) return user;
                    return { ...user, name, email, role };
                });
            } else {
                users.push({
                    id: nextId(users),
                    name,
                    email,
                    role,
                    status: "Active"
                });
            }

            saveState();
            renderUsers();
            closeUserModal();
        });
    }

    if (usersTbody) {
        usersTbody.addEventListener("click", (e) => {
            const row = e.target.closest("tr");
            if (!row) return;
            const userId = Number(row.dataset.userId);

            if (e.target.classList.contains("view-icon")) {
                openUserViewModal(userId);
            }

            if (userRole !== "admin") return;

            if (e.target.classList.contains("delete-icon")) {
                users = users.filter((user) => Number(user.id) !== userId);
                saveState();
                renderUsers();
            }

            if (e.target.classList.contains("edit-icon")) {
                const user = users.find((item) => Number(item.id) === userId);
                if (!user) return;
                editingUserId = userId;
                document.getElementById("new-user-name").value = user.name;
                document.getElementById("new-user-email").value = user.email;
                document.getElementById("new-user-role").value = user.role;
                openUserModal();
            }
        });
    }
}

function setupRequestsEvents() {
    const requestBtn = document.querySelector("#management-section-two .add-user-btn");
    const requestForm = document.getElementById("submit-request-form");

    if (requestBtn) requestBtn.addEventListener("click", openRequestModal);

    if (requestForm) {
        requestForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const duty = document.getElementById("request-duty-select")?.value;
            const type = document.getElementById("request-type")?.value;
            const reason = document.getElementById("request-reason")?.value.trim();
            const user = currentUser?.username || "Unknown User";

            if (!duty || !type || !reason) {
                alert("Please complete the request form");
                return;
            }

            requests.unshift({
                id: nextId(requests),
                user,
                duty,
                type,
                reason,
                date: new Date().toISOString().split("T")[0],
                status: "Pending"
            });

            saveState();
            renderRequests();
            closeRequestModal();
        });
    }

    const requestTbody = document.querySelector("#requestTable tbody");
    if (requestTbody) {
        requestTbody.addEventListener("change", (e) => {
            if (userRole !== "admin") return;
            const select = e.target.closest(".request-status-select");
            if (!select) return;

            const requestId = Number(select.dataset.requestId);
            const newStatus = select.value;

            requests = requests.map((req) => {
                if (Number(req.id) !== requestId) return req;
                return { ...req, status: newStatus };
            });

            saveState();
            renderRequests();
        });
    }
}

function setupSearch(inputSelector, rowSelector) {
    const input = document.querySelector(inputSelector);
    if (!input) return;

    input.addEventListener("input", () => {
        const query = input.value.trim().toLowerCase();
        const rows = document.querySelectorAll(rowSelector);

        rows.forEach((row) => {
            const content = row.textContent.toLowerCase();
            row.style.display = content.includes(query) ? "" : "none";
        });
    });
}

function setupContactForm() {
    const contactForm = document.querySelector("#contact form");
    if (!contactForm) return;

    contactForm.addEventListener("submit", function (e) {
        e.preventDefault();
        alert("Message sent successfully.");
        this.reset();
    });
}

function initialRender() {
    renderDuties();
    renderUsers();
    renderRequests();
    populateAssignDutyOptions();
    initDashboard();
}

// Expose for inline HTML handlers
window.openAssignModal = openAssignModal;
window.closeAssignModal = closeAssignModal;
window.openUserModal = openUserModal;
window.closeUserModal = closeUserModal;
window.openRequestModal = openRequestModal;
window.closeRequestModal = closeRequestModal;
window.toggleSwapField = toggleSwapField;
window.closeUserViewModal = closeUserViewModal;

document.addEventListener("DOMContentLoaded", () => {
    seedStorageFromDomIfMissing();
    loadState();

    setupLogout();
    setupMobileNav();
    setupDutiesEvents();
    setupUsersEvents();
    setupRequestsEvents();
    setupContactForm();

    setupSearch("#duties-section .search-section input", "#duties-section .duties-table tbody tr");
    setupSearch("#userSearch", "#user-section .user-table tbody tr");
    setupSearch("#requestSearch", "#requestTable tbody tr");

    initialRender();
    checkPermissions();

    document.addEventListener("click", (e) => {
        if (e.target.closest(".duty-action-dropdown")) return;
        document.querySelectorAll(".duty-action-dropdown.open").forEach((menu) => {
            menu.classList.remove("open");
        });
    });
});
