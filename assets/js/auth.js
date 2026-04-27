/**
 * auth.js
 * Handles login flow with username and password
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const roleSelect = document.getElementById('roleSelect');
    const authFields = document.getElementById('authFields');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const loginError = document.getElementById('loginError');
    
    // Check if already logged in and redirect
    const user = Store.getCurrentUser();
    if (user) {
        if (user.role === 'admin') {
            window.location.href = 'admin/dashboard.html';
        } else if (user.role === 'student') {
            window.location.href = 'student/dashboard.html';
        }
    }

    if (roleSelect) {
        roleSelect.addEventListener('change', () => {
            if (roleSelect.value === 'student') {
                authFields.classList.add('active');
                usernameInput.required = true;
                passwordInput.required = true;
            } else {
                authFields.classList.remove('active');
                usernameInput.required = false;
                passwordInput.required = false;
            }
            loginError.style.display = 'none';
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const selectedRole = roleSelect.value;
            const username = usernameInput.value;
            const password = passwordInput.value;
            
            if (selectedRole === 'admin') {
                const success = Store.loginAdmin();
                if (success) {
                    window.location.href = 'admin/dashboard.html';
                }
            } else if (selectedRole === 'student' && username && password) {
                const success = Store.login(selectedRole, username, password);
                if (success) {
                    window.location.href = 'student/dashboard.html';
                } else {
                    loginError.style.display = 'block';
                }
            }
        });
    }
});
