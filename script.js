// ==================== STORAGE KEYS & SEED DATA ====================
const STORAGE_KEYS = {
    currentUser: "currentUser",
    users: "rms_users",
    duties: "rms_duties",
    requests: "rms_requests"
};

const DEFAULT_USERS = [
    { id: 1, username: "admin", email: "admin@rms.com", password: "admin123", role: "admin", status: "Active" },
    { id: 2, username: "user", email: "user@rms.com", password: "user123", role: "user", status: "Active" },
    { id: 3, username: "John Smith", email: "john@mail.com", password: "user123", role: "user", status: "Active" },
    { id: 4, username: "Sarah Johnson", email: "sarah@mail.com", password: "user123", role: "user", status: "Active" },
    { id: 5, username: "David Wilson", email: "david@mail.com", password: "user123", role: "user", status: "Inactive" }
];

const DEFAULT_DUTIES = [
    { id: 1, name: "Cleaning", desc: "Clean main hall and workstation desks", assign: "John Smith", addedBy: "System", date: "2026-08-22", status: "pending" },
    { id: 2, name: "Cooking", desc: "Prepare lunch menu for afternoon team", assign: "Sarah Johnson", addedBy: "System", date: "2026-08-22", status: "completed" },
    { id: 3, name: "Laundry", desc: "Wash and fold linens in laundry room", assign: "user", addedBy: "admin", date: "2026-08-23", status: "pending" },
    { id: 4, name: "Gardening", desc: "Water lawn plants and trim courtyard hedges", assign: "David Wilson", addedBy: "System", date: "2026-08-24", status: "skipped" },
    { id: 5, name: "Maintenance", desc: "Inspect and replace light bulbs in hallway", assign: "John Smith", addedBy: "admin", date: "2026-08-25", status: "completed" },
    { id: 6, name: "Shopping", desc: "Restock coffee, tea, and kitchen pantry items", assign: "Sarah Johnson", addedBy: "admin", date: "2026-08-26", status: "completed" },
    { id: 7, name: "Cleaning", desc: "Deep sanitize kitchen counters and appliances", assign: "user", addedBy: "System", date: "2026-08-27", status: "pending" },
    { id: 8, name: "Other", desc: "Organize archived document boxes in storage", assign: "John Smith", addedBy: "System", date: "2026-08-28", status: "pending" }
];

const DEFAULT_REQUESTS = [
    { id: 1, user: "John Smith", duty: "Cleaning", type: "Skip", swapWith: "", reason: "Fever and rest advised", date: "2026-08-21", status: "Pending" },
    { id: 2, user: "Sarah Johnson", duty: "Cooking", type: "Swap", swapWith: "John Smith", reason: "Urgent family appointment", date: "2026-08-20", status: "Approved" },
    { id: 3, user: "user", duty: "Laundry", type: "Skip", swapWith: "", reason: "Final exam conflict", date: "2026-08-19", status: "Pending" },
    { id: 4, user: "David Wilson", duty: "Gardening", type: "Swap", swapWith: "Sarah Johnson", reason: "Shift overlap", date: "2026-08-18", status: "Rejected" }
];

// Helper state storage utilities
function readJson(key, fallback) {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : fallback;
    } catch (e) {
        return fallback;
    }
}

function writeJson(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function seedDefaultData() {
    if (!localStorage.getItem(STORAGE_KEYS.users)) {
        writeJson(STORAGE_KEYS.users, DEFAULT_USERS);
    } else {
        let usersList = readJson(STORAGE_KEYS.users, []);
        let adminExists = usersList.some(u => u.username === "admin" || u.email === "admin@rms.com");
        if (!adminExists) {
            usersList.unshift(DEFAULT_USERS[0], DEFAULT_USERS[1]);
            writeJson(STORAGE_KEYS.users, usersList);
        }
    }

    if (!localStorage.getItem(STORAGE_KEYS.duties)) {
        writeJson(STORAGE_KEYS.duties, DEFAULT_DUTIES);
    }

    if (!localStorage.getItem(STORAGE_KEYS.requests)) {
        writeJson(STORAGE_KEYS.requests, DEFAULT_REQUESTS);
    }
}

// Global application state variables
let currentUser = null;
let userRole = "user";
let duties = [];
let users = [];
let requests = [];

let editingDutyId = null;
let editingUserId = null;

let barChartInstance = null;
let doughnutChartInstance = null;
let userViewStatusChartInstance = null;
let userViewPieChartInstance = null;

// ==================== AUTHENTICATION MODULE ====================
let isLoginMode = true;

function setupAuthModule() {
    const authForm = document.getElementById("auth-form");
    const toggleAuthLink = document.getElementById("toggle-auth");
    const authTitle = document.getElementById("auth-title");
    const authSub = document.getElementById("auth-sub");
    const authBtn = document.getElementById("auth-btn");
    const switchText = document.getElementById("switch-text");
    const usernameField = document.getElementById("username-field");
    const togglePasswordBtn = document.getElementById("toggle-password");
    const passwordInput = document.getElementById("password");

    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener("click", () => {
            const isPassword = passwordInput.type === "password";
            passwordInput.type = isPassword ? "text" : "password";
            togglePasswordBtn.className = isPassword ? "fa-regular fa-eye-slash toggle-password" : "fa-regular fa-eye toggle-password";
        });
    }

    if (toggleAuthLink) {
        toggleAuthLink.addEventListener("click", (e) => {
            e.preventDefault();
            isLoginMode = !isLoginMode;

            if (!isLoginMode) {
                authTitle.textContent = "Create New Account";
                authSub.textContent = "Sign up to join your team roster";
                authBtn.querySelector("span").textContent = "Sign Up Account";
                switchText.textContent = "Already have an account?";
                toggleAuthLink.textContent = "Login";
                usernameField.style.display = "block";
                document.getElementById("username").required = true;
            } else {
                authTitle.textContent = "Roster Management System";
                authSub.textContent = "Sign in to access your roster dashboard";
                authBtn.querySelector("span").textContent = "Login to System";
                switchText.textContent = "Don't have an account?";
                toggleAuthLink.textContent = "Sign Up";
                usernameField.style.display = "none";
                document.getElementById("username").required = false;
            }
            authForm.reset();
        });
    }

    if (authForm) {
        authForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const usernameInput = document.getElementById("username").value.trim();
            const identifier = document.getElementById("email").value.trim().toLowerCase();
            const password = document.getElementById("password").value.trim();
            const role = document.getElementById("role").value;

            let currentUsersList = readJson(STORAGE_KEYS.users, DEFAULT_USERS);

            if (isLoginMode) {
                const validUser = currentUsersList.find(u =>
                    (u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier) &&
                    u.password === password &&
                    String(u.role).toLowerCase() === String(role).toLowerCase()
                );

                if (validUser) {
                    currentUser = validUser;
                    writeJson(STORAGE_KEYS.currentUser, validUser);
                    showAppView();
                } else {
                    alert("Invalid Login Credentials! Please verify username/email, password, and role.");
                }
            } else {
                if (!usernameInput) {
                    alert("Please enter a username.");
                    return;
                }

                const userExists = currentUsersList.some(u => u.email.toLowerCase() === identifier || u.username.toLowerCase() === usernameInput.toLowerCase());

                if (userExists) {
                    alert("An account with this email or username already exists!");
                    return;
                }

                const newUser = {
                    id: nextId(currentUsersList),
                    username: usernameInput,
                    email: identifier.includes("@") ? identifier : `${usernameInput.toLowerCase()}@mail.com`,
                    password: password,
                    role: role,
                    status: "Active"
                };

                currentUsersList.push(newUser);
                writeJson(STORAGE_KEYS.users, currentUsersList);
                alert("Account created successfully! Logging you in now...");

                currentUser = newUser;
                writeJson(STORAGE_KEYS.currentUser, newUser);
                showAppView();
            }
        });
    }
}

// Quick Autofill helper function for demo buttons
window.fillDemoCreds = function (userOrEmail, password, role) {
    if (!isLoginMode) {
        document.getElementById("toggle-auth").click();
    }
    document.getElementById("email").value = userOrEmail;
    document.getElementById("password").value = password;
    document.getElementById("role").value = role;
};

// ==================== VIEW SWITCHER ====================
function checkAuthAndRender() {
    currentUser = readJson(STORAGE_KEYS.currentUser, null);
    const authSection = document.getElementById("auth-section");
    const appSection = document.getElementById("app-section");

    if (currentUser) {
        authSection.style.display = "none";
        appSection.style.display = "block";
        userRole = String(currentUser.role || "user").toLowerCase();
        initApplication();
    } else {
        authSection.style.display = "flex";
        appSection.style.display = "none";
    }
}

function showAppView() {
    checkAuthAndRender();
}

function logout() {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
    currentUser = null;
    checkAuthAndRender();
}

// ==================== APPLICATION LOGIC ====================
function initApplication() {
    loadState();
    updateUserNav();
    checkPermissions();
    renderDuties();
    renderUsers();
    renderRequests();
    populateSelectOptions();
    initDashboard();
}

function loadState() {
    duties = readJson(STORAGE_KEYS.duties, DEFAULT_DUTIES);
    users = readJson(STORAGE_KEYS.users, DEFAULT_USERS);
    requests = readJson(STORAGE_KEYS.requests, DEFAULT_REQUESTS);
}

function saveState() {
    writeJson(STORAGE_KEYS.duties, duties);
    writeJson(STORAGE_KEYS.users, users);
    writeJson(STORAGE_KEYS.requests, requests);
}

function updateUserNav() {
    const navUserDisplay = document.getElementById("nav-user-display");
    if (navUserDisplay && currentUser) {
        const roleCapitalized = userRole.charAt(0).toUpperCase() + userRole.slice(1);
        navUserDisplay.textContent = `${currentUser.username || currentUser.email} (${roleCapitalized})`;
    }
}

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

function nextId(items) {
    return items.length ? Math.max(...items.map((i) => Number(i.id) || 0)) + 1 : 1;
}

// ==================== DUTIES RENDER & LOGIC ====================
function renderDuties() {
    const tbody = document.querySelector("#duties-section .duties-table tbody");
    if (!tbody) return;

    if (duties.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding: 20px; color:#94a3b8;">No duties found. Add a duty to get started!</td></tr>`;
        updateDutySummary();
        return;
    }

    tbody.innerHTML = duties
        .map((duty) => {
            const status = String(duty.status || "pending").toLowerCase();
            const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
            const isCompleted = status === "completed";
            const actionsHtml = userRole === "admin"
                ? `
                    <div class="duty-action-dropdown" data-duty-id="${duty.id}">
                        <button type="button" class="duty-action-btn">Actions <i class="fa-solid fa-chevron-down" style="font-size:0.7rem;"></i></button>
                        <div class="duty-action-menu">
                            <button type="button" class="duty-menu-item" data-action="edit"><i class="fa-regular fa-pen-to-square"></i> Edit</button>
                            <button type="button" class="duty-menu-item" data-action="delete"><i class="fa-regular fa-trash-can" style="color:#ef4444;"></i> Delete</button>
                        </div>
                    </div>
                `
                : `<span style="font-size:0.8rem; color:#94a3b8;">No Actions</span>`;

            return `
                <tr data-duty-id="${duty.id}">
                    <td><input type="checkbox" class="duty-checkbox" ${isCompleted ? "checked" : ""} onchange="toggleDutyCompletion(${duty.id}, this.checked)"></td>
                    <td><strong>#${duty.id}</strong></td>
                    <td><strong>${duty.name}</strong></td>
                    <td>${duty.desc}</td>
                    <td><span class="user-name-tag" style="font-size:0.78rem;">${duty.assign}</span></td>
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

window.toggleDutyCompletion = function (dutyId, isChecked) {
    duties = duties.map(d => {
        if (Number(d.id) === Number(dutyId)) {
            return { ...d, status: isChecked ? "completed" : "pending" };
        }
        return d;
    });
    saveState();
    renderDuties();
    initDashboard();
};

function updateDutySummary() {
    const totalCount = document.getElementById("summary-total-duties");
    const completedCount = document.getElementById("summary-completed-duties");
    const pendingCount = document.getElementById("summary-pending-duties");
    const skippedCount = document.getElementById("summary-skipped-duties");
    const heroDutyCount = document.getElementById("hero-duty-count");

    const completed = duties.filter((d) => String(d.status).toLowerCase() === "completed").length;
    const pending = duties.filter((d) => String(d.status).toLowerCase() === "pending").length;
    const skipped = duties.filter((d) => String(d.status).toLowerCase() === "skipped").length;

    if (totalCount) totalCount.textContent = String(duties.length);
    if (completedCount) completedCount.textContent = String(completed);
    if (pendingCount) pendingCount.textContent = String(pending);
    if (skippedCount) skippedCount.textContent = String(skipped);
    if (heroDutyCount) heroDutyCount.textContent = String(duties.length);
}

// Populate user selects in modals dynamically
function populateSelectOptions() {
    const dutyUserSelect = document.getElementById("dutyUser");
    const assignUserSelect = document.getElementById("assign-user-select");
    const swapUserSelect = document.getElementById("swap-user-select");
    const assignDutySelect = document.getElementById("assign-duty-select");
    const requestDutySelect = document.getElementById("request-duty-select");

    const userNames = users.map(u => u.username || u.name);

    function setOptions(selectEl, optionsArray, placeholder) {
        if (!selectEl) return;
        const currentVal = selectEl.value;
        selectEl.innerHTML = `<option value="">${placeholder}</option>`;
        optionsArray.forEach(opt => {
            const el = document.createElement("option");
            el.value = opt;
            el.textContent = opt;
            selectEl.appendChild(el);
        });
        if (currentVal && optionsArray.includes(currentVal)) selectEl.value = currentVal;
    }

    setOptions(dutyUserSelect, userNames, "Select User");
    setOptions(assignUserSelect, userNames, "Choose a user");
    setOptions(swapUserSelect, userNames, "Choose a user");

    const dutyNames = duties.map(d => d.name);
    const uniqueDutyNames = Array.from(new Set([...dutyNames, "Cleaning", "Cooking", "Laundry", "Gardening", "Maintenance", "Shopping", "Other"]));
    setOptions(assignDutySelect, uniqueDutyNames, "Choose a duty");
    setOptions(requestDutySelect, uniqueDutyNames, "Choose a duty");
}

// ==================== USERS RENDER & LOGIC ====================
function renderUsers() {
    const tbody = document.querySelector("#user-section .user-table tbody");
    const heroUserCount = document.getElementById("hero-user-count");
    if (heroUserCount) heroUserCount.textContent = String(users.length);

    if (!tbody) return;

    if (users.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 20px; color:#94a3b8;">No users registered yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = users
        .map((u) => {
            const statusClass = String(u.status || "Active").toLowerCase();
            const displayName = u.username || u.name;
            const adminActions = `
                <i class="fa-regular fa-eye view-icon" title="View Dashboard" onclick="openUserViewModal(${u.id})"></i>
                <i class="fa-regular fa-pen-to-square edit-icon admin-only" title="Edit User" onclick="openUserModalForEdit(${u.id})"></i>
                <i class="fa-regular fa-trash-can delete-icon admin-only" title="Delete User" onclick="deleteUser(${u.id})"></i>
            `;
            const userActions = `<i class="fa-regular fa-eye view-icon" title="View Dashboard" onclick="openUserViewModal(${u.id})"></i>`;

            return `
                <tr data-user-id="${u.id}">
                    <td><strong>#${u.id}</strong></td>
                    <td class="user-name"><strong>${displayName}</strong></td>
                    <td>${u.email}</td>
                    <td><span class="badge-role">${u.role}</span></td>
                    <td><span class="badge-status ${statusClass}">${u.status || "Active"}</span></td>
                    <td class="actions">
                        ${userRole === "admin" ? adminActions : userActions}
                    </td>
                </tr>
            `;
        })
        .join("");

    checkPermissions();
}

function deleteUser(userId) {
    if (confirm("Are you sure you want to delete this user?")) {
        users = users.filter(u => Number(u.id) !== Number(userId));
        saveState();
        renderUsers();
        populateSelectOptions();
        initDashboard();
    }
}

// ==================== REQUESTS RENDER & LOGIC ====================
function renderRequests() {
    const tbody = document.querySelector("#requestTable tbody");
    if (!tbody) return;

    if (requests.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 20px; color:#94a3b8;">No requests submitted yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = requests
        .map((req) => {
            const typeClass = String(req.type || "Skip").toLowerCase();
            const statusClass = String(req.status || "Pending").toLowerCase();
            const statusValue = req.status || "Pending";

            const statusHtml = userRole === "admin"
                ? `
                    <select class="request-status-select" data-request-id="${req.id}" onchange="updateRequestStatus(${req.id}, this.value)">
                        <option value="Pending" ${statusValue === "Pending" ? "selected" : ""}>Pending</option>
                        <option value="Approved" ${statusValue === "Approved" ? "selected" : ""}>Approve</option>
                        <option value="Rejected" ${statusValue === "Rejected" ? "selected" : ""}>Reject</option>
                    </select>
                `
                : `<span class="badge-status ${statusClass}">${statusValue}</span>`;

            return `
                <tr data-request-id="${req.id}">
                    <td><strong>#${req.id}</strong></td>
                    <td>${req.user}</td>
                    <td><strong>${req.duty}</strong> ${req.swapWith ? `<span style="font-size:0.75rem; color:#6b21a8;">(Swap with ${req.swapWith})</span>` : ""}</td>
                    <td><span class="badge-type ${typeClass}">${req.type}</span></td>
                    <td>${req.reason}</td>
                    <td>${req.date}</td>
                    <td>${statusHtml}</td>
                </tr>
            `;
        })
        .join("");
}

// LOGICAL FIX: When Admin approves a Request, automatically update the corresponding Duty in Roster!
window.updateRequestStatus = function (reqId, newStatus) {
    const targetReq = requests.find(r => Number(r.id) === Number(reqId));

    requests = requests.map(req => {
        if (Number(req.id) === Number(reqId)) {
            return { ...req, status: newStatus };
        }
        return req;
    });

    if (targetReq && newStatus === "Approved") {
        if (targetReq.type === "Skip") {
            // Find duty by name & user and mark skipped
            duties = duties.map(d => {
                if (d.name === targetReq.duty && d.assign === targetReq.user) {
                    return { ...d, status: "skipped" };
                }
                return d;
            });
        } else if (targetReq.type === "Swap" && targetReq.swapWith) {
            // Find duty and swap assignment to new user
            duties = duties.map(d => {
                if (d.name === targetReq.duty && d.assign === targetReq.user) {
                    return { ...d, assign: targetReq.swapWith };
                }
                return d;
            });
        }
    }

    saveState();
    renderRequests();
    renderDuties();
    initDashboard();
};

// ==================== DASHBOARD CHARTS MODULE ("CHARTE") ====================
function initDashboard() {
    const dashTitle = document.getElementById("dash-title");
    const statCompleted = document.getElementById("stat-completed");
    const statPending = document.getElementById("stat-pending");
    const statSkipped = document.getElementById("stat-skipped");
    const statTotal = document.getElementById("stat-total");

    if (!dashTitle || !statCompleted || !statPending || !statSkipped || !statTotal) return;

    const isAdmin = userRole === "admin";
    dashTitle.textContent = isAdmin ? "Admin Roster Analytics" : "My Personal Duty Dashboard";

    const currentUserName = (currentUser?.username || currentUser?.email || "").toLowerCase();

    const visibleDuties = isAdmin
        ? duties
        : duties.filter((duty) => (duty.assign || "").toLowerCase() === currentUserName);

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

    renderDashboardCharts(stats, isAdmin ? duties : visibleDuties, isAdmin);
}

function renderDashboardCharts(stats, chartDuties, isAdmin) {
    const barCanvas = document.getElementById("barchart");
    const doughnutCanvas = document.getElementById("doughnut");

    if (typeof Chart === "undefined") return;

    // 1. Doughnut Chart (Status Distribution)
    if (doughnutCanvas) {
        if (doughnutChartInstance) doughnutChartInstance.destroy();

        doughnutChartInstance = new Chart(doughnutCanvas, {
            type: "doughnut",
            data: {
                labels: ["Completed", "Pending", "Skipped"],
                datasets: [{
                    data: [stats.completed, stats.pending, stats.skipped],
                    backgroundColor: ["#10b981", "#0284c7", "#ef4444"],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: { color: "#cbd5e1", font: { size: 12 } }
                    }
                }
            }
        });
    }

    // 2. Bar Chart (Duties Per User for Admin / Personal Breakdown for User)
    if (barCanvas) {
        if (barChartInstance) barChartInstance.destroy();

        let labels = ["No Duties"];
        let data = [0];

        if (isAdmin) {
            const userCounts = {};

            // Initialize all active users with 0
            users.forEach(u => {
                userCounts[u.username || u.name] = 0;
            });

            chartDuties.forEach((d) => {
                const assignee = d.assign || "Unassigned";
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
                datasets: [{
                    label: isAdmin ? "Duties Assigned per Member" : "My Duty Status",
                    data,
                    backgroundColor: "#38bdf8",
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: "#cbd5e1" } }
                },
                scales: {
                    x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" } },
                    y: { beginAtZero: true, ticks: { color: "#94a3b8", precision: 0 }, grid: { color: "rgba(255,255,255,0.06)" } }
                }
            }
        });
    }
}

// ==================== MODALS OPEN/CLOSE CONTROL ====================
function openDutyModalForCreate() {
    editingDutyId = null;
    document.getElementById("dutyModalTitle").textContent = "Add New Duty";
    document.getElementById("add-duty-form").reset();
    document.getElementById("dutyStatus").value = "pending";
    document.getElementById("dutyModal").style.display = "flex";
}

function openDutyModalForEdit(dutyId) {
    const duty = duties.find(d => Number(d.id) === Number(dutyId));
    if (!duty) return;

    editingDutyId = duty.id;
    document.getElementById("dutyModalTitle").textContent = "Edit Duty";
    document.getElementById("dutyName").value = duty.name;
    document.getElementById("dutyDesc").value = duty.desc;
    document.getElementById("dutyUser").value = duty.assign;
    document.getElementById("dutyDate").value = duty.date;
    document.getElementById("dutyStatus").value = String(duty.status).toLowerCase();
    document.getElementById("dutyModal").style.display = "flex";
}

function closeDutyModal() {
    document.getElementById("dutyModal").style.display = "none";
}

function openAssignModal() {
    populateSelectOptions();
    document.getElementById("assign-modal").style.display = "flex";
}

function closeAssignModal() {
    document.getElementById("assign-modal").style.display = "none";
}

function openUserModal() {
    editingUserId = null;
    document.getElementById("userModalTitle").textContent = "Add User";
    document.getElementById("add-user-form").reset();
    document.getElementById("user-modal").style.display = "flex";
}

window.openUserModalForEdit = function (userId) {
    const user = users.find(u => Number(u.id) === Number(userId));
    if (!user) return;

    editingUserId = userId;
    document.getElementById("userModalTitle").textContent = "Edit User";
    document.getElementById("new-user-name").value = user.username || user.name;
    document.getElementById("new-user-email").value = user.email;
    document.getElementById("new-user-role").value = user.role;
    document.getElementById("user-modal").style.display = "flex";
};

function closeUserModal() {
    document.getElementById("user-modal").style.display = "none";
}

window.openUserViewModal = function (userId) {
    const user = users.find(u => Number(u.id) === Number(userId));
    if (!user) return;

    const userDuties = duties.filter(d => String(d.assign).toLowerCase() === String(user.username || user.name).toLowerCase());
    const completed = userDuties.filter(d => String(d.status).toLowerCase() === "completed").length;
    const pending = userDuties.filter(d => String(d.status).toLowerCase() === "pending").length;
    const skipped = userDuties.filter(d => String(d.status).toLowerCase() === "skipped").length;

    document.getElementById("view-user-id").textContent = user.id;
    document.getElementById("view-user-name").textContent = user.username || user.name;
    document.getElementById("view-user-email").textContent = user.email;
    document.getElementById("view-user-role").textContent = user.role;
    document.getElementById("view-user-status").textContent = user.status || "Active";
    document.getElementById("view-user-dashboard").textContent =
        `Total Assigned Duties: ${userDuties.length} | Completed: ${completed} | Pending: ${pending} | Skipped: ${skipped}`;

    renderUserViewChart({ completed, pending, skipped });
    document.getElementById("user-view-modal").style.display = "flex";
};

function closeUserViewModal() {
    if (userViewStatusChartInstance) { userViewStatusChartInstance.destroy(); userViewStatusChartInstance = null; }
    if (userViewPieChartInstance) { userViewPieChartInstance.destroy(); userViewPieChartInstance = null; }
    document.getElementById("user-view-modal").style.display = "none";
}

function renderUserViewChart(stats) {
    const statusCanvas = document.getElementById("view-user-chart-status");
    const pieCanvas = document.getElementById("view-user-chart-pie");
    if (!statusCanvas || !pieCanvas || typeof Chart === "undefined") return;

    if (userViewStatusChartInstance) userViewStatusChartInstance.destroy();
    if (userViewPieChartInstance) userViewPieChartInstance.destroy();

    userViewStatusChartInstance = new Chart(statusCanvas, {
        type: "bar",
        data: {
            labels: ["Completed", "Pending", "Skipped"],
            datasets: [{
                label: "Duty Breakdown",
                data: [stats.completed, stats.pending, stats.skipped],
                backgroundColor: ["#10b981", "#0284c7", "#ef4444"],
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
    });

    userViewPieChartInstance = new Chart(pieCanvas, {
        type: "doughnut",
        data: {
            labels: ["Completed", "Pending", "Skipped"],
            datasets: [{
                data: [stats.completed, stats.pending, stats.skipped],
                backgroundColor: ["#10b981", "#0284c7", "#ef4444"],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom" } }
        }
    });
}

function openRequestModal() {
    populateSelectOptions();
    document.getElementById("request-modal").style.display = "flex";
}

function closeRequestModal() {
    document.getElementById("request-modal").style.display = "none";
    document.getElementById("submit-request-form").reset();
    document.getElementById("swap-user-group").style.display = "none";
}

function toggleSwapField() {
    const type = document.getElementById("request-type")?.value;
    const swapGroup = document.getElementById("swap-user-group");
    if (swapGroup) swapGroup.style.display = type === "Swap" ? "block" : "none";
}

// Make modal openers globally available
window.openDutyModalForCreate = openDutyModalForCreate;
window.closeDutyModal = closeDutyModal;
window.openAssignModal = openAssignModal;
window.closeAssignModal = closeAssignModal;
window.openUserModal = openUserModal;
window.closeUserModal = closeUserModal;
window.closeUserViewModal = closeUserViewModal;
window.openRequestModal = openRequestModal;
window.closeRequestModal = closeRequestModal;
window.toggleSwapField = toggleSwapField;

// ==================== EVENT LISTENERS SETUP ====================
function setupEventListeners() {
    document.querySelectorAll(".logout-btn").forEach(btn => {
        btn.addEventListener("click", logout);
    });

    const hamburger = document.getElementById("hamburger");
    const navLinks = document.getElementById("nav-links");
    if (hamburger && navLinks) {
        hamburger.addEventListener("click", () => navLinks.classList.toggle("active"));
        navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", () => navLinks.classList.remove("active")));
    }

    const navItems = document.querySelectorAll(".nav-item");
    navItems.forEach(item => {
        item.addEventListener("click", function() {
            navItems.forEach(i => i.classList.remove("active"));
            this.classList.add("active");
        });
    });

    const addDutyBtn = document.querySelector("#duties-section .add-btn");
    const assignDutyBtn = document.querySelector("#duties-section .assign-btn");
    const addDutyForm = document.getElementById("add-duty-form");
    const cancelDutyBtn = document.getElementById("cancelBtn");
    const dutyTbody = document.querySelector("#duties-section .duties-table tbody");

    if (addDutyBtn) addDutyBtn.addEventListener("click", openDutyModalForCreate);
    if (assignDutyBtn) assignDutyBtn.addEventListener("click", openAssignModal);
    if (cancelDutyBtn) cancelDutyBtn.addEventListener("click", closeDutyModal);

    if (addDutyForm) {
        addDutyForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("dutyName").value;
            const desc = document.getElementById("dutyDesc").value.trim();
            const date = document.getElementById("dutyDate").value;
            const assign = document.getElementById("dutyUser").value;
            const status = document.getElementById("dutyStatus").value;

            if (editingDutyId !== null) {
                duties = duties.map(d => {
                    if (Number(d.id) === Number(editingDutyId)) {
                        return { ...d, name, desc, date, assign, status };
                    }
                    return d;
                });
            } else {
                duties.push({
                    id: nextId(duties),
                    name,
                    desc,
                    assign,
                    addedBy: currentUser ? (currentUser.username || currentUser.email) : "System",
                    date,
                    status
                });
            }

            saveState();
            renderDuties();
            populateSelectOptions();
            initDashboard();
            closeDutyModal();
        });
    }

    if (dutyTbody) {
        dutyTbody.addEventListener("click", (e) => {
            const actionBtn = e.target.closest(".duty-action-btn");
            if (actionBtn) {
                const dropdown = actionBtn.closest(".duty-action-dropdown");
                document.querySelectorAll(".duty-action-dropdown.open").forEach(d => {
                    if (d !== dropdown) d.classList.remove("open");
                });
                if (dropdown) dropdown.classList.toggle("open");
                return;
            }

            const menuItem = e.target.closest(".duty-menu-item");
            if (menuItem) {
                const dropdown = menuItem.closest(".duty-action-dropdown");
                const dutyId = Number(dropdown.dataset.dutyId);
                const action = menuItem.dataset.action;

                dropdown.classList.remove("open");
                if (action === "edit") {
                    openDutyModalForEdit(dutyId);
                } else if (action === "delete") {
                    if (confirm("Are you sure you want to delete this duty?")) {
                        duties = duties.filter(d => Number(d.id) !== dutyId);
                        saveState();
                        renderDuties();
                        populateSelectOptions();
                        initDashboard();
                    }
                }
            }
        });
    }

    const assignForm = document.getElementById("assign-duty-form");
    if (assignForm) {
        assignForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("assign-duty-select").value;
            const assign = document.getElementById("assign-user-select").value;
            const date = document.getElementById("assign-duty-date").value;

            duties.push({
                id: nextId(duties),
                name,
                desc: "Assigned Roster Task",
                assign,
                addedBy: currentUser ? (currentUser.username || currentUser.email) : "Admin",
                date,
                status: "pending"
            });

            saveState();
            renderDuties();
            populateSelectOptions();
            initDashboard();
            closeAssignModal();
            assignForm.reset();
        });
    }

    const addUserBtn = document.querySelector("#user-section .add-user-btn");
    const addUserForm = document.getElementById("add-user-form");

    if (addUserBtn) addUserBtn.addEventListener("click", openUserModal);

    if (addUserForm) {
        addUserForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("new-user-name").value.trim();
            const email = document.getElementById("new-user-email").value.trim();
            const role = document.getElementById("new-user-role").value;

            if (editingUserId !== null) {
                users = users.map(u => {
                    if (Number(u.id) === Number(editingUserId)) {
                        return { ...u, username: name, email, role };
                    }
                    return u;
                });
            } else {
                users.push({
                    id: nextId(users),
                    username: name,
                    email,
                    password: "user123",
                    role,
                    status: "Active"
                });
            }

            saveState();
            renderUsers();
            populateSelectOptions();
            initDashboard();
            closeUserModal();
        });
    }

    const requestForm = document.getElementById("submit-request-form");
    if (requestForm) {
        requestForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const duty = document.getElementById("request-duty-select").value;
            const type = document.getElementById("request-type").value;
            const swapWith = document.getElementById("swap-user-select")?.value || "";
            const reason = document.getElementById("request-reason").value.trim();

            requests.unshift({
                id: nextId(requests),
                user: currentUser ? (currentUser.username || currentUser.email) : "Team Member",
                duty,
                type,
                swapWith,
                reason,
                date: new Date().toISOString().split("T")[0],
                status: "Pending"
            });

            saveState();
            renderRequests();
            closeRequestModal();
        });
    }

    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
        contactForm.addEventListener("submit", (e) => {
            e.preventDefault();
            alert("Thank you! Your message has been sent to system administration.");
            contactForm.reset();
        });
    }

    document.addEventListener("click", (e) => {
        if (!e.target.closest(".duty-action-dropdown")) {
            document.querySelectorAll(".duty-action-dropdown.open").forEach(d => d.classList.remove("open"));
        }
    });

    setupSearchFilter("#dutySearch", "#duties-section .duties-table tbody tr");
    setupSearchFilter("#userSearch", "#user-section .user-table tbody tr");
    setupSearchFilter("#requestSearch", "#requestTable tbody tr");
}

function setupSearchFilter(inputSelector, rowSelector) {
    const input = document.querySelector(inputSelector);
    if (!input) return;

    input.addEventListener("input", () => {
        const query = input.value.trim().toLowerCase();
        const rows = document.querySelectorAll(rowSelector);

        rows.forEach(row => {
            const content = row.textContent.toLowerCase();
            row.style.display = content.includes(query) ? "" : "none";
        });
    });
}

document.addEventListener("DOMContentLoaded", () => {
    seedDefaultData();
    setupAuthModule();
    setupEventListeners();
    checkAuthAndRender();
});
