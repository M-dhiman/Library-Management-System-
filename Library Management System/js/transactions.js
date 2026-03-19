/**
 * transactions.js - Issue, Return, and Reserve
 */

const transactions = {
    init: () => {
        transactions.render();
        transactions.populateDropdowns();
    },

    render: () => {
        const issued = db.getAll(DB_KEYS.ISSUED).reverse();
        const books = db.getAll(DB_KEYS.BOOKS);
        const users = db.getAll(DB_KEYS.USERS);
        const search = document.getElementById('transSearch').value.toLowerCase();
        
        const filtered = issued.filter(i => {
            const book = books.find(b => b.id === i.bookId) || { title: '' };
            const user = users.find(u => u.id === i.userId) || { name: '' };
            return book.title.toLowerCase().includes(search) || user.name.toLowerCase().includes(search);
        });

        const tbody = document.querySelector('#transTable tbody');
        tbody.innerHTML = filtered.map(i => {
            const book = books.find(b => b.id === i.bookId) || { title: 'Unknown' };
            const user = users.find(u => u.id === i.userId) || { name: 'Unknown' };
            const isOverdue = i.status === 'issued' && new Date(i.dueDate) < new Date();
            
            return `
                <tr>
                    <td><div style="font-weight: 700;">${book.title}</div></td>
                    <td>${user.name}</td>
                    <td>${i.issueDate}</td>
                    <td><span style="color: ${isOverdue ? 'var(--danger)' : 'inherit'}; font-weight: ${isOverdue ? '700' : 'normal'}">${i.dueDate}</span></td>
                    <td>${i.returnDate || '-'}</td>
                    <td><span style="font-weight: 700; color: ${i.fine > 0 ? 'var(--danger)' : 'var(--success)'}">${i.fine > 0 ? '₹' + i.fine : '-'}</span></td>
                    <td>
                        <span class="badge" style="background: ${i.status === 'returned' ? '#dcfce7' : (isOverdue ? '#fee2e2' : '#fef9c3')}; 
                                         color: ${i.status === 'returned' ? '#166534' : (isOverdue ? '#991b1b' : '#854d0e')}">
                            ${i.status.toUpperCase()}
                        </span>
                    </td>
                    <td>
                        ${i.status === 'issued' ? `<button onclick="transactions.returnBook(${i.id})" class="btn btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">Return</button>` : '<span style="color: var(--text-muted); font-size: 0.8rem;">Completed</span>'}
                    </td>
                </tr>
            `;
        }).join('');
    },

    populateDropdowns: () => {
        const userSelect = document.getElementById('userSelect');
        const bookSelect = document.getElementById('bookSelect');
        if (!userSelect || !bookSelect) return;

        const users = db.getAll(DB_KEYS.USERS).filter(u => u.status === 'active');
        const books = db.getAll(DB_KEYS.BOOKS);

        userSelect.innerHTML = '<option value="">-- Select User --</option>' + users.map(u => `<option value="${u.id}">${u.name} (@${u.username})</option>`).join('');
        bookSelect.innerHTML = '<option value="">-- Select Book --</option>' + books.map(b => `<option value="${b.id}" ${b.available <= 0 ? 'disabled' : ''}>${b.title} (${b.available} avail)</option>`).join('');
    },

    issue: (e) => {
        e.preventDefault();
        const userId = Number(document.getElementById('userSelect').value);
        const bookId = Number(document.getElementById('bookSelect').value);
        const issueDate = document.getElementById('issueDate').value;
        
        const bookList = db.getAll(DB_KEYS.BOOKS);
        const bookIndex = bookList.findIndex(b => b.id === bookId);

        if (bookIndex !== -1 && bookList[bookIndex].available > 0) {
            const dueDate = new Date(issueDate);
            dueDate.setDate(dueDate.getDate() + 14); // 14 days loan

            const newIssue = {
                bookId,
                userId,
                issueDate,
                dueDate: dueDate.toISOString().split('T')[0],
                returnDate: null,
                status: 'issued',
                fine: 0
            };

            db.add(DB_KEYS.ISSUED, newIssue);
            
            bookList[bookIndex].available -= 1;
            db.setAll(DB_KEYS.BOOKS, bookList);
            
            db.log(auth.getSession().id, `Issued book ${bookList[bookIndex].title} to user ID ${userId}`);
            ui.showToast('Book issued successfully');
            ui.closeModal('issueModal');
            transactions.render();
            transactions.populateDropdowns();
        } else {
            ui.showToast('Book not available', 'error');
        }
    },

    returnBook: (id) => {
        const issued = db.getAll(DB_KEYS.ISSUED);
        const index = issued.findIndex(i => i.id === id);
        if (index === -1) return;

        const books = db.getAll(DB_KEYS.BOOKS);
        const bookIndex = books.findIndex(b => b.id === issued[index].bookId);

        const today = new Date();
        const dueDate = new Date(issued[index].dueDate);
        let fine = 0;

        if (today > dueDate) {
            const diffTime = Math.abs(today - dueDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            fine = diffDays * 10; // ₹10 per day
        }

        issued[index].returnDate = today.toISOString().split('T')[0];
        issued[index].status = 'returned';
        issued[index].fine = fine;

        if (fine > 0) {
            const fines = db.getAll(DB_KEYS.FINES);
            fines.push({
                id: Date.now(),
                userId: issued[index].userId,
                amount: fine,
                reason: `Late return: ${books[bookIndex].title}`,
                date: issued[index].returnDate,
                status: 'unpaid'
            });
            db.setAll(DB_KEYS.FINES, fines);
        }

        db.setAll(DB_KEYS.ISSUED, issued);

        if (bookIndex !== -1) {
            books[bookIndex].available += 1;
            db.setAll(DB_KEYS.BOOKS, books);
            
            // Check reservations
            transactions.checkReservations(issued[index].bookId);
        }

        ui.showToast(fine > 0 ? `Returned with ₹${fine} fine` : 'Returned successfully');
        transactions.render();
        transactions.populateDropdowns();
    },

    reserve: () => {
        const userId = auth.getSession().id;
        const bookId = Number(document.getElementById('reserveBookId').value);
        
        const reservations = db.getAll(DB_KEYS.RESERVATIONS);
        if (reservations.some(r => r.bookId === bookId && r.userId === userId && r.status === 'pending')) {
            ui.showToast('Already reserved this book', 'error');
            return;
        }

        db.add(DB_KEYS.RESERVATIONS, {
            bookId,
            userId,
            timestamp: new Date().toISOString(),
            status: 'pending'
        });

        ui.showToast('Book reserved! You will be notified when it returns.');
        ui.closeModal('reserveModal');
    },

    checkReservations: (bookId) => {
        const reservations = db.getAll(DB_KEYS.RESERVATIONS);
        const pending = reservations.find(r => r.bookId === bookId && r.status === 'pending');
        if (pending) {
            pending.status = 'notified';
            db.setAll(DB_KEYS.RESERVATIONS, reservations);
            // In a real app, send email/notification. Here we just update DB.
        }
    }
};
