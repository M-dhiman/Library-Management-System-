/**
 * users.js - Admin User Management
 */

const users = {
    render: () => {
        const userList = db.getAll(DB_KEYS.USERS);
        const search = document.getElementById('userSearch').value.toLowerCase();
        const role = document.getElementById('roleFilter').value;
        
        const filtered = userList.filter(u => {
            const matchesSearch = u.name.toLowerCase().includes(search) || u.username.toLowerCase().includes(search) || u.email.toLowerCase().includes(search);
            const matchesRole = role === '' || u.role === role;
            return matchesSearch && matchesRole;
        });

        const tbody = document.querySelector('#usersTable tbody');
        tbody.innerHTML = filtered.map(u => `
            <tr>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <div class="avatar" style="width: 32px; height: 32px; font-size: 0.8rem;">${u.name.charAt(0)}</div>
                        <div>
                            <div style="font-weight: 700;">${u.name}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted);">@${u.username}</div>
                        </div>
                    </div>
                </td>
                <td>${u.email}</td>
                <td style="text-transform: capitalize;">${u.role}</td>
                <td><span class="badge ${u.status === 'active' ? 'badge-active' : 'badge-blocked'}">${u.status.toUpperCase()}</span></td>
                <td>${new Date(u.joined).toLocaleDateString()}</td>
                <td>
                    <div style="display: flex; gap: 0.5rem;">
                        <button onclick="users.toggleStatus(${u.id})" class="btn btn-ghost" style="padding: 0.4rem; color: ${u.status === 'active' ? 'var(--danger)' : 'var(--success)'};" title="${u.status === 'active' ? 'Block' : 'Unblock'}">
                            ${u.status === 'active' ? '🚫' : '🔓'}
                        </button>
                        <button onclick="users.viewDetails(${u.id})" class="btn btn-ghost" style="padding: 0.4rem;" title="View Details">👁️</button>
                        ${u.id !== auth.getSession().id ? `<button onclick="users.deleteConfirm(${u.id})" class="btn btn-ghost" style="padding: 0.4rem; color: var(--danger);" title="Delete">🗑️</button>` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    },

    toggleStatus: (id) => {
        const userList = db.getAll(DB_KEYS.USERS);
        const index = userList.findIndex(u => u.id === id);
        if (index === -1) return;
        
        userList[index].status = userList[index].status === 'active' ? 'blocked' : 'active';
        db.setAll(DB_KEYS.USERS, userList);
        
        ui.showToast(`User ${userList[index].status === 'active' ? 'unblocked' : 'blocked'}`);
        users.render();
    },

    deleteConfirm: (id) => {
        if (confirm('Delete this user? All their records will remain but account will be gone.')) {
            db.delete(DB_KEYS.USERS, id);
            ui.showToast('User deleted', 'error');
            users.render();
        }
    },

    viewDetails: (id) => {
        const user = db.getAll(DB_KEYS.USERS).find(u => u.id === id);
        const issued = db.getAll(DB_KEYS.ISSUED).filter(i => i.userId === id);
        const books = db.getAll(DB_KEYS.BOOKS);

        const details = document.getElementById('userDetails');
        details.innerHTML = `
            <div style="display: flex; align-items: center; gap: 1.5rem; margin-bottom: 2rem;">
                <div class="avatar" style="width: 64px; height: 64px; font-size: 1.5rem;">${user.name.charAt(0)}</div>
                <div>
                    <h2>${user.name}</h2>
                    <p style="color: var(--text-muted);">Joined on ${new Date(user.joined).toLocaleDateString()}</p>
                </div>
            </div>
            
            <h3>Borrowing History</h3>
            <div class="table-container" style="margin-top: 1rem; max-height: 300px; overflow-y: auto;">
                <table>
                    <thead>
                        <tr>
                            <th>Book</th>
                            <th>Status</th>
                            <th>Fine</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${issued.map(i => {
                            const b = books.find(book => book.id === i.bookId) || { title: 'Unknown' };
                            return `
                                <tr>
                                    <td>${b.title}</td>
                                    <td><span class="badge ${i.status === 'returned' ? 'badge-active' : 'badge-warning'}">${i.status}</span></td>
                                    <td>₹${i.fine}</td>
                                </tr>
                            `;
                        }).join('') || '<tr><td colspan="3">No history found</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;

        ui.openModal('userModal');
    }
};
