/**
 * books.js - Book Management Logic
 */

const books = {
    render: (page = 1) => {
        const bookList = db.getAll(DB_KEYS.BOOKS);
        const search = document.getElementById('bookSearch').value.toLowerCase();
        const category = document.getElementById('catFilter').value;
        const sort = document.getElementById('sortFilter').value;
        
        let filtered = bookList.filter(b => {
            const matchesSearch = b.title.toLowerCase().includes(search) || b.author.toLowerCase().includes(search) || b.isbn.includes(search);
            const matchesCat = category === '' || b.category === category;
            return matchesSearch && matchesCat;
        });

        // Sorting
        if (sort === 'az') filtered.sort((a, b) => a.title.localeCompare(b.title));
        else if (sort === 'za') filtered.sort((a, b) => b.title.localeCompare(a.title));
        else if (sort === 'newest') filtered.sort((a, b) => new Date(b.addedDate) - new Date(a.addedDate));

        // Pagination (10 per page)
        const itemsPerPage = 10;
        const totalPages = Math.ceil(filtered.length / itemsPerPage);
        const start = (page - 1) * itemsPerPage;
        const paginated = filtered.slice(start, start + itemsPerPage);

        const tbody = document.querySelector('#booksTable tbody');
        tbody.innerHTML = paginated.map(b => `
            <tr>
                <td>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <img src="${b.image || '../assets/book-placeholder.png'}" style="width: 40px; height: 55px; border-radius: 4px; object-fit: cover; border: 1px solid var(--border);">
                        <div>
                            <div style="font-weight: 700;">${b.title}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted);">${b.author}</div>
                        </div>
                    </div>
                </td>
                <td style="font-family: monospace;">${b.isbn}</td>
                <td><span class="badge" style="background: rgba(99, 102, 241, 0.1); color: var(--primary);">${b.category}</span></td>
                <td style="text-align: center;">${b.quantity}</td>
                <td style="text-align: center;"><span style="font-weight: 700; color: ${b.available > 0 ? 'var(--success)' : 'var(--danger)'}">${b.available}</span></td>
                <td><span style="font-size: 0.8rem; color: var(--text-muted);">${b.rack}</span></td>
                <td>
                    <div style="display: flex; gap: 0.5rem;">
                        <button onclick="books.editModal(${b.id})" class="btn btn-ghost" style="padding: 0.4rem;" title="Edit">✏️</button>
                        ${auth.getSession().role === 'admin' ? `<button onclick="books.deleteConfirm(${b.id})" class="btn btn-ghost" style="padding: 0.4rem; color: var(--danger);" title="Delete">🗑️</button>` : ''}
                    </div>
                </td>
            </tr>
        `).join('');

        books.renderPagination(totalPages, page);
    },

    renderPagination: (total, current) => {
        const container = document.getElementById('pagination');
        if (!container) return;
        let html = '';
        for (let i = 1; i <= total; i++) {
            html += `<button class="btn ${i === current ? 'btn-primary' : 'btn-ghost'}" onclick="books.render(${i})" style="padding: 0.5rem 0.8rem;">${i}</button>`;
        }
        container.innerHTML = html;
    },

    save: (e) => {
        e.preventDefault();
        const id = document.getElementById('bookId').value;
        const bookData = {
            title: document.getElementById('title').value,
            author: document.getElementById('author').value,
            isbn: document.getElementById('isbn').value,
            category: document.getElementById('category').value,
            quantity: Number(document.getElementById('quantity').value),
            rack: document.getElementById('rack').value,
            publisher: document.getElementById('publisher').value,
            year: document.getElementById('year').value,
            image: document.getElementById('imagePreview').src.startsWith('data') ? document.getElementById('imagePreview').src : null
        };

        if (id) {
            const oldBook = db.getAll(DB_KEYS.BOOKS).find(b => b.id === Number(id));
            const diff = bookData.quantity - oldBook.quantity;
            bookData.available = Math.max(0, oldBook.available + diff);
            db.update(DB_KEYS.BOOKS, id, bookData);
            ui.showToast('Book updated successfully');
        } else {
            const booksList = db.getAll(DB_KEYS.BOOKS);
            if (booksList.some(b => b.isbn === bookData.isbn)) {
                ui.showToast('ISBN already exists', 'error');
                return;
            }
            bookData.available = bookData.quantity;
            bookData.addedDate = new Date().toISOString();
            db.add(DB_KEYS.BOOKS, bookData);
            ui.showToast('New book added');
        }

        ui.closeModal('bookModal');
        books.render();
    },

    editModal: (id) => {
        const book = db.getAll(DB_KEYS.BOOKS).find(b => b.id === Number(id));
        if (!book) return;

        document.getElementById('bookId').value = book.id;
        document.getElementById('title').value = book.title;
        document.getElementById('author').value = book.author;
        document.getElementById('isbn').value = book.isbn;
        document.getElementById('category').value = book.category;
        document.getElementById('quantity').value = book.quantity;
        document.getElementById('rack').value = book.rack;
        document.getElementById('publisher').value = book.publisher;
        document.getElementById('year').value = book.year;
        document.getElementById('imagePreview').src = book.image || '../assets/book-placeholder.png';

        ui.openModal('bookModal');
    },

    deleteConfirm: (id) => {
        if (confirm('Are you sure you want to delete this book?')) {
            db.delete(DB_KEYS.BOOKS, id);
            ui.showToast('Book deleted', 'error');
            books.render();
        }
    },

    handleImageUpload: (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                document.getElementById('imagePreview').src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    }
};
