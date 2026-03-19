/**
 * auth.js - Session Management and RBAC
 */

const auth = {
    login: (email, password) => {
        const users = db.getAll(DB_KEYS.USERS);
        const user = users.find(u => u.email === email && u.password === password);
        
        if (!user) return { success: false, message: 'Invalid email or password' };
        if (user.status === 'blocked') return { success: false, message: 'Account blocked. Contact admin.' };

        const session = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            isLoggedIn: true
        };
        
        localStorage.setItem(DB_KEYS.AUTH, JSON.stringify(session));
        db.log(user.id, 'Logged in');
        return { success: true, role: user.role };
    },

    register: (userData) => {
        const users = db.getAll(DB_KEYS.USERS);
        if (users.some(u => u.email === userData.email)) {
            return { success: false, message: 'Email already exists' };
        }
        
        const newUser = {
            ...userData,
            id: Date.now(),
            status: 'active',
            favorites: [],
            recentlyViewed: [],
            joined: new Date().toISOString()
        };
        
        db.add(DB_KEYS.USERS, newUser);
        db.log(newUser.id, 'Registered new account');
        return { success: true };
    },

    logout: () => {
        const session = auth.getSession();
        if (session) db.log(session.id, 'Logged out');
        localStorage.removeItem(DB_KEYS.AUTH);
        window.location.href = '../index.html';
    },

    getSession: () => {
        try {
            return JSON.parse(localStorage.getItem(DB_KEYS.AUTH));
        } catch (e) {
            return null;
        }
    },

    requireAuth: (requiredRole = null) => {
        const session = auth.getSession();
        const path = window.location.pathname;
        const isIndex = path.endsWith('index.html') || path === '/' || path.endsWith('/');

        if (!session) {
            if (!isIndex) {
                // If not on login page and no session, redirect to login
                const prefix = path.includes('/pages/') ? '../' : '';
                window.location.href = prefix + 'index.html';
            }
        } else {
            if (isIndex) {
                // If on login page and has session, redirect to dashboard
                const prefix = path.includes('/pages/') ? '' : 'pages/';
                window.location.href = prefix + 'dashboard.html';
            } else if (requiredRole && session.role !== requiredRole) {
                // RBAC: If role doesn't match, redirect to dashboard
                window.location.href = 'dashboard.html';
            }
        }
    }
};

// Auto-run auth check on script load
// Note: We don't call it here globally to avoid redirect loops if scripts are loaded in wrong order.
// Each page should call it in its own script.
