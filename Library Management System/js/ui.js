/**
 * ui.js - Shared UI components and utilities
 */

const ui = {
    init: () => {
        ui.initTheme();
        ui.renderSidebar();
        ui.initLoader();
    },

    initTheme: () => {
        const savedTheme = localStorage.getItem(DB_KEYS.THEME) || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    },

    toggleTheme: () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem(DB_KEYS.THEME, newTheme);
    },

    renderSidebar: () => {
        const sidebar = document.querySelector('.sidebar');
        if (!sidebar) return;

        const session = auth.getSession();
        if (!session) return;

        const isAdmin = session.role === 'admin';
        
        sidebar.innerHTML = `
            <div class="sidebar-logo">
                <span class="logo-icon">📚</span>
                <span class="logo-text">ALMS <span>Pro</span></span>
            </div>
            
            <nav class="sidebar-nav">
                <a href="dashboard.html" class="nav-link"><span>📊</span> Dashboard</a>
                <a href="books.html" class="nav-link"><span>📖</span> Books Management</a>
                <a href="transactions.html" class="nav-link"><span>🔄</span> Transactions</a>
                ${isAdmin ? '<a href="users.html" class="nav-link"><span>👥</span> User Management</a>' : ''}
                ${isAdmin ? '<a href="reports.html" class="nav-link"><span>📈</span> Reports & Logs</a>' : ''}
                <a href="profile.html" class="nav-link"><span>👤</span> My Profile</a>
            </nav>
            
            <div class="sidebar-footer">
                <div class="user-chip">
                    <div class="avatar">${session.name.charAt(0)}</div>
                    <div class="info">
                        <span class="name">${session.name}</span>
                        <span class="role">${session.role}</span>
                    </div>
                </div>
                <div class="actions">
                    <button class="theme-btn" onclick="ui.toggleTheme()" title="Toggle Theme">🌓</button>
                    <button class="logout-btn" onclick="auth.logout()" title="Logout">🚪</button>
                </div>
            </div>
        `;
        
        // Highlight active link
        const currentPath = window.location.pathname.split('/').pop();
        sidebar.querySelectorAll('.nav-link').forEach(link => {
            if (link.getAttribute('href') === currentPath) link.classList.add('active');
        });
    },

    initLoader: () => {
        const loader = document.getElementById('pageLoader');
        if (loader) {
            setTimeout(() => {
                loader.classList.add('hide');
            }, 500);
        } else {
            const newLoader = document.createElement('div');
            newLoader.id = 'pageLoader';
            newLoader.className = 'page-loader';
            newLoader.innerHTML = '<div class="spinner"></div>';
            document.body.appendChild(newLoader);
            
            window.addEventListener('load', () => {
                setTimeout(() => {
                    newLoader.classList.add('hide');
                }, 500);
            });
        }
    },

    showToast: (message, type = 'success') => {
        let container = document.getElementById('toastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toastContainer';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${type === 'success' ? '✅' : '❌'}</span>
            <span class="toast-msg">${message}</span>
        `;
        
        container.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 500);
        }, 3000);
    },

    openModal: (id) => {
        const modal = document.getElementById(id);
        if (modal) {
            modal.style.display = 'flex';
            modal.classList.add('show');
        }
    },

    closeModal: (id) => {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.remove('show');
            setTimeout(() => modal.style.display = 'none', 300);
        }
    }
};

// Initialize UI on DOMContentLoaded
document.addEventListener('DOMContentLoaded', ui.init);
