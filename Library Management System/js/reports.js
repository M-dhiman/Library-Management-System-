/**
 * reports.js - Analytics and CSV Export
 */

const reports = {
    render: () => {
        const logs = db.getAll(DB_KEYS.LOGS).reverse();
        const users = db.getAll(DB_KEYS.USERS);
        
        const tbody = document.querySelector('#logsTable tbody');
        tbody.innerHTML = logs.map(l => {
            const u = users.find(user => user.id === l.userId) || { name: 'System' };
            return `
                <tr>
                    <td>${new Date(l.timestamp).toLocaleString()}</td>
                    <td><div style="font-weight: 600;">${u.name}</div></td>
                    <td>${l.action}</td>
                </tr>
            `;
        }).join('');
    },

    exportToCSV: (type) => {
        let data = [];
        let filename = '';
        
        if (type === 'books') {
            data = db.getAll(DB_KEYS.BOOKS);
            filename = 'books_inventory.csv';
        } else if (type === 'issued') {
            const issued = db.getAll(DB_KEYS.ISSUED);
            const books = db.getAll(DB_KEYS.BOOKS);
            const users = db.getAll(DB_KEYS.USERS);
            data = issued.map(i => ({
                Book: (books.find(b => b.id === i.bookId) || {}).title,
                User: (users.find(u => u.id === i.userId) || {}).name,
                IssueDate: i.issueDate,
                DueDate: i.dueDate,
                Status: i.status,
                Fine: i.fine
            }));
            filename = 'issued_report.csv';
        }

        if (data.length === 0) {
            ui.showToast('No data to export', 'error');
            return;
        }

        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(h => `"${row[h] || ''}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        ui.showToast(`Exported ${filename}`);
    }
};
