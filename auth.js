document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("auth-form");
    const toggleAuth = document.getElementById("toggle-auth");
    const authTitle = document.getElementById("auth-title");
    const authSub = document.getElementById("auth-sub");
    const authBtn = document.getElementById("auth-btn");
    const switchText = document.getElementById("switch-text");
    const usernameField = document.getElementById("username-field");

    let isLogin = true;

    usernameField.style.display = "none";

    // Toggle Login / Signup
    toggleAuth.addEventListener("click", function (e) {
        e.preventDefault();
        isLogin = !isLogin;

        if (!isLogin) {
            authTitle.textContent = "Create Account";
            authSub.textContent = "Sign up to continue";
            authBtn.textContent = "Sign Up";
            switchText.textContent = "Already have an account?";
            toggleAuth.textContent = "Login";
            usernameField.style.display = "block";
        } else {
            authTitle.textContent = "Roster Management System";
            authSub.textContent = "Sign in to your account";
            authBtn.textContent = "Login";
            switchText.textContent = "Don't have an account?";
            toggleAuth.textContent = "Sign Up";
            usernameField.style.display = "none";
        }

        form.reset();
    });

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value.trim();
        const role = document.getElementById("role").value;

        let users = JSON.parse(localStorage.getItem("users")) || [];

        // LOGIN
        if (isLogin) {

            const validUser = users.find(
                user => user.email === email &&
                    user.password === password &&
                    user.role === role
            );

            if (validUser) {
                localStorage.setItem("currentUser", JSON.stringify(validUser));
                window.location.href = "index.html";
            } else {
                alert("Invalid Credentials!");
            }

        } else {

            if (!username) {
                alert("Username required!");
                return;
            }

            const exists = users.find(user => user.email === email);

            if (exists) {
                alert("Email already registered!");
                return;
            }

            const newUser = { username, email, password, role };

            users.push(newUser);
            localStorage.setItem("users", JSON.stringify(users));

            alert("Account created! Please login.");
            toggleAuth.click();
        }

        form.reset();
    });

});