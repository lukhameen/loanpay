let currentUser = null;

// Initialize admin dashboard
(async function init() {
    currentUser = await checkAuth();

    if (currentUser.role !== 'admin') {
        window.location.href = 'user.html';
        return;
    }

    document.getElementById('admin-name').textContent = currentUser.full_name;

    // Setup navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            if (link.getAttribute('onclick')) return;

            e.preventDefault();
            const page = link.dataset.page;
            if (page) switchPage(page);
        });
    });

    // Load initial data
    loadDashboard();
    loadSettings();
})();

function switchPage(page) {
    // Update active nav
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector(`[data-page="${page}"]`)?.classList.add('active');

    // Show page
    document.querySelectorAll('.page-content').forEach(content => {
        content.classList.add('hidden');
    });
    document.getElementById(`${page}-page`)?.classList.remove('hidden');

    // Load page data
    switch(page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'pending':
            loadPendingPayments();
            break;
        case 'quickloan':
            loadQuickLoans();
            break;
        case 'loans':
            loadLoans();
            break;
        case 'users':
            loadUsers();
            break;
        case 'settings':
            loadSettings();
            break;
    }
}

async function loadDashboard() {
    try {
        // Load stats
        const [loansRes, paymentsRes, usersRes] = await Promise.all([
            fetch(`${API_BASE}/loans.php?action=list`),
            fetch(`${API_BASE}/payments.php?action=pending`),
            fetch(`${API_BASE}/users.php?action=list`)
        ]);

        const loansData = await loansRes.json();
        const paymentsData = await paymentsRes.json();
        const usersData = await usersRes.json();

        if (loansData.success) {
            const activeLoans = loansData.loans.filter(l => l.status === 'active');
            const totalOutstanding = activeLoans.reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0);

            document.getElementById('active-loans').textContent = activeLoans.length;
            document.getElementById('total-amount').textContent = formatCurrency(totalOutstanding);
        }

        if (paymentsData.success) {
            document.getElementById('pending-payments').textContent = paymentsData.payments.length;
        }

        if (usersData.success) {
            const borrowers = usersData.users.filter(u => u.role === 'user');
            document.getElementById('total-users').textContent = borrowers.length;
        }

        // Load recent payments
        const recentRes = await fetch(`${API_BASE}/payments.php?action=list`);
        const recentData = await recentRes.json();

        if (recentData.success) {
            displayRecentPayments(recentData.payments.slice(0, 10));
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

function displayRecentPayments(payments) {
    const container = document.getElementById('recent-payments');

    if (payments.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No payments yet</p>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>User</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
    `;

    payments.forEach(payment => {
        html += `
            <tr>
                <td>${escapeHtml(payment.full_name)}</td>
                <td>${formatCurrency(payment.amount)}</td>
                <td>${formatDate(payment.payment_date)}</td>
                <td><span class="badge badge-${payment.status}">${payment.status}</span></td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

async function loadPendingPayments() {
    try {
        const response = await fetch(`${API_BASE}/payments.php?action=pending`);
        const data = await response.json();

        if (data.success) {
            displayPendingPayments(data.payments);
        }
    } catch (error) {
        console.error('Error loading pending payments:', error);
    }
}

function displayPendingPayments(payments) {
    const container = document.getElementById('pending-payments-list');

    if (payments.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No pending payments</p>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>User</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Notes</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    payments.forEach(payment => {
        html += `
            <tr>
                <td>${escapeHtml(payment.full_name)}</td>
                <td>${formatCurrency(payment.amount)}</td>
                <td>${formatDate(payment.payment_date)}</td>
                <td>${escapeHtml(payment.notes) || '-'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-success btn-sm" onclick="approvePayment(${payment.id})">Approve</button>
                        <button class="btn btn-danger btn-sm" onclick="rejectPayment(${payment.id})">Reject</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

async function approvePayment(paymentId) {
    if (!confirm('Are you sure you want to approve this payment?')) return;

    try {
        const response = await fetch(`${API_BASE}/payments.php?action=approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ payment_id: paymentId })
        });

        const data = await response.json();

        if (data.success) {
            alert('Payment approved successfully!');
            loadPendingPayments();
            loadDashboard();
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error approving payment');
    }
}

async function rejectPayment(paymentId) {
    if (!confirm('Are you sure you want to reject this payment?')) return;

    try {
        const response = await fetch(`${API_BASE}/payments.php?action=reject`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ payment_id: paymentId })
        });

        const data = await response.json();

        if (data.success) {
            alert('Payment rejected');
            loadPendingPayments();
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error rejecting payment');
    }
}

async function loadLoans() {
    try {
        const response = await fetch(`${API_BASE}/loans.php?action=list`);
        const data = await response.json();

        if (data.success) {
            displayLoans(data.loans);
        }
    } catch (error) {
        console.error('Error loading loans:', error);
    }
}

function displayLoans(loans) {
    const container = document.getElementById('loans-list');

    if (loans.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No loans yet</p>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Borrower</th>
                    <th>Phone</th>
                    <th>Total Amount</th>
                    <th>Remaining</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    loans.forEach(loan => {
        html += `
            <tr>
                <td>${escapeHtml(loan.full_name)}</td>
                <td>${escapeHtml(loan.phone_number) || '-'}</td>
                <td>${formatCurrency(loan.total_amount)}</td>
                <td>${formatCurrency(loan.remaining_amount)}</td>
                <td><span class="badge badge-${loan.status}">${loan.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary btn-sm" onclick="editLoan(${loan.id}, ${loan.total_amount})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteLoan(${loan.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

async function showAddLoanModal() {
    // Load users for dropdown
    const response = await fetch(`${API_BASE}/users.php?action=list`);
    const data = await response.json();

    if (data.success) {
        const select = document.getElementById('loan-user');
        select.innerHTML = '<option value="">Select a user</option>';

        data.users.filter(u => u.role === 'user').forEach(user => {
            select.innerHTML += `<option value="${user.id}">${escapeHtml(user.full_name)} (${escapeHtml(user.username)})</option>`;
        });

        document.getElementById('add-loan-modal').classList.add('show');
    }
}

document.getElementById('add-loan-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const userId = document.getElementById('loan-user').value;
    const amount = document.getElementById('loan-amount').value;

    try {
        const response = await fetch(`${API_BASE}/loans.php?action=create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ user_id: userId, amount })
        });

        const data = await response.json();

        if (data.success) {
            closeModal('add-loan-modal');
            e.target.reset();
            loadLoans();
            loadDashboard();
        } else {
            showMessage('loan-error', data.message);
        }
    } catch (error) {
        showMessage('loan-error', 'Error creating loan');
    }
});

function editLoan(loanId, currentAmount) {
    document.getElementById('edit-loan-id').value = loanId;
    document.getElementById('edit-loan-amount').value = currentAmount;
    document.getElementById('edit-loan-modal').classList.add('show');
}

document.getElementById('edit-loan-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const loanId = document.getElementById('edit-loan-id').value;
    const amount = document.getElementById('edit-loan-amount').value;

    try {
        const response = await fetch(`${API_BASE}/loans.php?action=update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ loan_id: loanId, amount })
        });

        const data = await response.json();

        if (data.success) {
            closeModal('edit-loan-modal');
            loadLoans();
            loadDashboard();
        } else {
            showMessage('edit-loan-error', data.message);
        }
    } catch (error) {
        showMessage('edit-loan-error', 'Error updating loan');
    }
});

async function deleteLoan(loanId) {
    if (!confirm('Are you sure you want to delete this loan? This will also delete all payment records.')) return;

    try {
        const response = await fetch(`${API_BASE}/loans.php?action=delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ loan_id: loanId })
        });

        const data = await response.json();

        if (data.success) {
            loadLoans();
            loadDashboard();
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error deleting loan');
    }
}

async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE}/users.php?action=list`);
        const data = await response.json();

        if (data.success) {
            displayUsers(data.users);
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

function displayUsers(users) {
    const container = document.getElementById('users-list');

    const borrowers = users.filter(u => u.role === 'user');

    if (borrowers.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No users yet</p>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Full Name</th>
                    <th>Username</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Address</th>
                    <th>Joined</th>
                </tr>
            </thead>
            <tbody>
    `;

    borrowers.forEach(user => {
        html += `
            <tr>
                <td>${escapeHtml(user.full_name)}</td>
                <td>${escapeHtml(user.username)}</td>
                <td>${escapeHtml(user.phone_number) || '-'}</td>
                <td>${escapeHtml(user.email) || '-'}</td>
                <td>${escapeHtml(user.address) || '-'}</td>
                <td>${formatDate(user.created_at)}</td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

function showAddUserModal() {
    document.getElementById('add-user-modal').classList.add('show');
}

document.getElementById('add-user-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = {
        username: document.getElementById('user-username').value,
        password: document.getElementById('user-password').value,
        full_name: document.getElementById('user-fullname').value,
        email: document.getElementById('user-email').value,
        phone_number: document.getElementById('user-phone').value,
        address: document.getElementById('user-address').value,
        role: 'user'
    };

    try {
        const response = await fetch(`${API_BASE}/users.php?action=create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams(formData)
        });

        const data = await response.json();

        if (data.success) {
            closeModal('add-user-modal');
            e.target.reset();
            loadUsers();
            loadDashboard();
        } else {
            showMessage('user-error', data.message);
        }
    } catch (error) {
        showMessage('user-error', 'Error creating user');
    }
});

async function loadSettings() {
    try {
        const [settingsRes, quotesRes] = await Promise.all([
            fetch(`${API_BASE}/settings.php?action=get`),
            fetch(`${API_BASE}/settings.php?action=quotes_list`)
        ]);

        const settingsData = await settingsRes.json();
        const quotesData = await quotesRes.json();

        if (settingsData.success) {
            const quotesEnabled = settingsData.settings.motivational_quotes_enabled === 'true';
            document.getElementById('quotes-toggle').checked = quotesEnabled;
        }

        if (quotesData.success) {
            displayQuotes(quotesData.quotes);
        }
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

document.getElementById('quotes-toggle')?.addEventListener('change', async (e) => {
    const enabled = e.target.checked ? 'true' : 'false';

    try {
        await fetch(`${API_BASE}/settings.php?action=update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                setting_key: 'motivational_quotes_enabled',
                setting_value: enabled
            })
        });
    } catch (error) {
        console.error('Error updating setting:', error);
    }
});

function displayQuotes(quotes) {
    const container = document.getElementById('quotes-list');

    if (quotes.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No quotes yet</p>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Quote</th>
                    <th>Author</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    quotes.forEach(quote => {
        html += `
            <tr>
                <td>${escapeHtml(quote.quote)}</td>
                <td>${escapeHtml(quote.author)}</td>
                <td><span class="badge ${quote.is_active ? 'badge-active' : 'badge-pending'}">${quote.is_active ? 'Active' : 'Inactive'}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary btn-sm" onclick="toggleQuote(${quote.id})">Toggle</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteQuote(${quote.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

function showAddQuoteModal() {
    document.getElementById('add-quote-modal').classList.add('show');
}

document.getElementById('add-quote-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const quote = document.getElementById('quote-text').value;
    const author = document.getElementById('quote-author').value;

    try {
        const response = await fetch(`${API_BASE}/settings.php?action=add_quote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ quote, author })
        });

        const data = await response.json();

        if (data.success) {
            closeModal('add-quote-modal');
            e.target.reset();
            loadSettings();
        } else {
            showMessage('quote-error', data.message);
        }
    } catch (error) {
        showMessage('quote-error', 'Error adding quote');
    }
});

async function toggleQuote(quoteId) {
    try {
        await fetch(`${API_BASE}/settings.php?action=toggle_quote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ quote_id: quoteId })
        });

        loadSettings();
    } catch (error) {
        alert('Error updating quote');
    }
}

async function deleteQuote(quoteId) {
    if (!confirm('Are you sure you want to delete this quote?')) return;

    try {
        await fetch(`${API_BASE}/settings.php?action=delete_quote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ quote_id: quoteId })
        });

        loadSettings();
    } catch (error) {
        alert('Error deleting quote');
    }
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}
