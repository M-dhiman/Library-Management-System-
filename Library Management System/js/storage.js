/**
 * storage.js - Central Data Management (LocalStorage Version)
 */

const DB_KEYS = {
    USERS: 'alms_users',
    BOOKS: 'alms_books',
    ISSUED: 'alms_issued',
    FINES: 'alms_fines',
    RESERVATIONS: 'alms_reservations',
    LOGS: 'alms_logs',
    AUTH: 'alms_auth_session',
    THEME: 'alms_theme'
};

function initDatabase() {
    // Check if users exist, otherwise create default users
    if (!localStorage.getItem(DB_KEYS.USERS)) {
        const defaultUsers = [
            { 
                id: 1, name: 'Admin User', email: 'admin@gmail.com', username: 'admin', 
                password: 'admin123', role: 'admin', status: 'active', 
                favorites: [], recentlyViewed: [], joined: new Date().toISOString() 
            },
            { 
                id: 2, name: 'Standard User', email: 'user@gmail.com', username: 'user', 
                password: 'user123', role: 'user', status: 'active', 
                favorites: [], recentlyViewed: [], joined: new Date().toISOString() 
            }
        ];
        localStorage.setItem(DB_KEYS.USERS, JSON.stringify(defaultUsers));
        console.log("Database initialized with default users.");
    }

    // Initialize books if empty
    if (!localStorage.getItem(DB_KEYS.BOOKS)) {
        const defaultBooks = [
            { 
                id: 1, title: 'Clean Code', author: 'Robert C. Martin', isbn: '9780132350884', 
                category: 'Programming', quantity: 10, available: 10, rack: 'A-101', 
                publisher: 'Prentice Hall', year: '2008', image: null, addedDate: new Date().toISOString() 
            },
            { 
                id: 2, title: 'The Pragmatic Programmer', author: 'Andrew Hunt', isbn: '9780201616224', 
                category: 'Programming', quantity: 5, available: 5, rack: 'B-202', 
                publisher: 'Addison-Wesley', year: '1999', image: null, addedDate: new Date().toISOString() 
            }
        ];
        localStorage.setItem(DB_KEYS.BOOKS, JSON.stringify(defaultBooks));
    }

    // Initialize other keys
    [DB_KEYS.ISSUED, DB_KEYS.FINES, DB_KEYS.RESERVATIONS, DB_KEYS.LOGS].forEach(key => {
        if (!localStorage.getItem(key)) {
            localStorage.setItem(key, JSON.stringify([]));
        }
    });
}

// Global DB helper object
const db = {
    getAll: (key) => {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error("Error reading from localStorage:", e);
            return [];
        }
    },
    
    setAll: (key, data) => {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error("Error writing to localStorage:", e);
        }
    },
    
    add: (key, item) => {
        const data = db.getAll(key);
        if (!item.id) item.id = Date.now() + Math.floor(Math.random() * 1000);
        data.push(item);
        db.setAll(key, data);
        return item;
    },
    
    update: (key, id, updates) => {
        const data = db.getAll(key);
        const index = data.findIndex(i => i.id === Number(id));
        if (index !== -1) {
            data[index] = { ...data[index], ...updates };
            db.setAll(key, data);
            return true;
        }
        return false;
    },
    
    delete: (key, id) => {
        const data = db.getAll(key);
        const filtered = data.filter(i => i.id !== Number(id));
        db.setAll(key, filtered);
        return true;
    },

    log: (userId, action) => {
        const log = { userId, action, timestamp: new Date().toISOString() };
        db.add(DB_KEYS.LOGS, log);
    },

    getSession: () => {
        try {
            return JSON.parse(localStorage.getItem(DB_KEYS.AUTH));
        } catch (e) {
            return null;
        }
    }
};

// Ensure database is initialized
initDatabase();
