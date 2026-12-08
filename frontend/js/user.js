let currentUser = null;
let userLoans = [];

// Initialize user dashboard
(async function init() {
    currentUser = await checkAuth();

    if (currentUser.role !== 'user') {
        window.location.href = 'admin.html';
        return;
    }

    document.getElementById('user-name').textContent = currentUser.full_name;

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
    loadMotivationalQuote();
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
        case 'payments':
            loadPayments();
            break;
        case 'profile':
            loadProfile();
            break;
    }
}

async function loadMotivationalQuote() {
    try {
        const response = await fetch(`${API_BASE}/settings.php?action=quotes`);
        const data = await response.json();

        if (data.success && data.enabled && data.quote) {
            const container = document.getElementById('motivational-quote-container');
            container.innerHTML = `
                <div class="quote-box">
                    <div class="quote-text">"${escapeHtml(data.quote.quote)}"</div>
                    <div class="quote-author">- ${escapeHtml(data.quote.author)}</div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading quote:', error);
    }
}

async function loadDashboard() {
    try {
        const response = await fetch(`${API_BASE}/loans.php?action=list`);
        const data = await response.json();

        if (data.success) {
            userLoans = data.loans;
            displayLoans(data.loans);
            updateStats(data.loans);
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

function updateStats(loans) {
    const totalBorrowed = loans.reduce((sum, l) => sum + parseFloat(l.total_amount), 0);
    const totalRemaining = loans.reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0);
    const totalPaid = totalBorrowed - totalRemaining;

    document.getElementById('total-borrowed').textContent = formatCurrency(totalBorrowed);
    document.getElementById('total-paid').textContent = formatCurrency(totalPaid);
    document.getElementById('remaining-balance').textContent = formatCurrency(totalRemaining);
}

function displayLoans(loans) {
    const container = document.getElementById('loans-list');

    if (loans.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No loans yet</p>';
        return;
    }

    let html = '';

    loans.forEach(loan => {
        const progress = ((parseFloat(loan.total_amount) - parseFloat(loan.remaining_amount)) / parseFloat(loan.total_amount)) * 100;

        html += `
            <div class="card" style="margin-bottom: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px;">
                    <div>
                        <h3 style="margin-bottom: 5px;">Loan #${loan.id}</h3>
                        <span class="badge badge-${loan.status}">${loan.status}</span>
                    </div>
                    <button class="btn btn-primary btn-sm neon-button" onclick="showPaymentModal(${loan.id})">
                        Make Payment
                    </button>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 15px;">
                    <div>
                        <div style="color: var(--text-secondary); font-size: 12px; margin-bottom: 5px;">Total Amount</div>
                        <div style="font-size: 18px; font-weight: 600; color: var(--purple-light);">${formatCurrency(loan.total_amount)}</div>
                    </div>
                    <div>
                        <div style="color: var(--text-secondary); font-size: 12px; margin-bottom: 5px;">Paid</div>
                        <div style="font-size: 18px; font-weight: 600; color: var(--success);">${formatCurrency(parseFloat(loan.total_amount) - parseFloat(loan.remaining_amount))}</div>
                    </div>
                    <div>
                        <div style="color: var(--text-secondary); font-size: 12px; margin-bottom: 5px;">Remaining</div>
                        <div style="font-size: 18px; font-weight: 600; color: var(--warning);">${formatCurrency(loan.remaining_amount)}</div>
                    </div>
                </div>

                <div style="background: var(--tertiary-dark); border-radius: 8px; height: 10px; overflow: hidden;">
                    <div style="background: linear-gradient(135deg, var(--purple-neon) 0%, var(--pink-neon) 100%); height: 100%; width: ${progress}%; transition: width 0.3s ease;"></div>
                </div>
                <div style="text-align: center; margin-top: 5px; font-size: 12px; color: var(--text-secondary);">
                    ${progress.toFixed(1)}% Complete
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function showPaymentModal(loanId) {
    const loan = userLoans.find(l => l.id === loanId);

    if (!loan) return;

    document.getElementById('payment-loan-id').value = loanId;
    document.getElementById('loan-details').innerHTML = `
        <div style="margin-bottom: 10px;"><strong>Loan ID:</strong> #${loan.id}</div>
        <div style="margin-bottom: 10px;"><strong>Total Amount:</strong> ${formatCurrency(loan.total_amount)}</div>
        <div style="margin-bottom: 10px;"><strong>Remaining:</strong> ${formatCurrency(loan.remaining_amount)}</div>
        <div><strong>Status:</strong> <span class="badge badge-${loan.status}">${loan.status}</span></div>
    `;

    document.getElementById('payment-amount').value = '';
    document.getElementById('payment-notes').value = '';
    document.getElementById('payment-modal').classList.add('show');
}

document.getElementById('payment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const loanId = document.getElementById('payment-loan-id').value;
    const amount = document.getElementById('payment-amount').value;
    const notes = document.getElementById('payment-notes').value;

    try {
        const response = await fetch(`${API_BASE}/payments.php?action=submit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ loan_id: loanId, amount, notes })
        });

        const data = await response.json();

        if (data.success) {
            showMessage('payment-success', data.message, 'success');
            setTimeout(() => {
                closeModal('payment-modal');
                loadDashboard();
                loadMotivationalQuote(); // Show new motivational quote
            }, 2000);
        } else {
            showMessage('payment-error', data.message);
        }
    } catch (error) {
        showMessage('payment-error', 'Error submitting payment');
    }
});

async function loadPayments() {
    try {
        const response = await fetch(`${API_BASE}/payments.php?action=list`);
        const data = await response.json();

        if (data.success) {
            displayPayments(data.payments);
        }
    } catch (error) {
        console.error('Error loading payments:', error);
    }
}

function displayPayments(payments) {
    const container = document.getElementById('payments-list');

    if (payments.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No payments yet</p>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Loan ID</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th>Approved By</th>
                </tr>
            </thead>
            <tbody>
    `;

    payments.forEach(payment => {
        html += `
            <tr>
                <td>#${payment.loan_id}</td>
                <td>${formatCurrency(payment.amount)}</td>
                <td>${formatDate(payment.payment_date)}</td>
                <td><span class="badge badge-${payment.status}">${payment.status}</span></td>
                <td>${escapeHtml(payment.notes) || '-'}</td>
                <td>${payment.approved_by_name || '-'}</td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

async function loadProfile() {
    try {
        const response = await fetch(`${API_BASE}/users.php?action=profile`);
        const data = await response.json();

        if (data.success) {
            const user = data.user;
            document.getElementById('profile-username').value = user.username;
            document.getElementById('profile-fullname').value = user.full_name;
            document.getElementById('profile-email').value = user.email || '';
            document.getElementById('profile-phone').value = user.phone_number || '';
            document.getElementById('profile-address').value = user.address || '';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = {
        user_id: currentUser.id,
        full_name: document.getElementById('profile-fullname').value,
        email: document.getElementById('profile-email').value,
        phone_number: document.getElementById('profile-phone').value,
        address: document.getElementById('profile-address').value
    };

    try {
        const response = await fetch(`${API_BASE}/users.php?action=update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams(formData)
        });

        const data = await response.json();

        if (data.success) {
            showMessage('profile-success', data.message, 'success');
        } else {
            showMessage('profile-error', data.message);
        }
    } catch (error) {
        showMessage('profile-error', 'Error updating profile');
    }
});

document.getElementById('password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword !== confirmPassword) {
        showMessage('password-error', 'Passwords do not match');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/users.php?action=change_password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                user_id: currentUser.id,
                old_password: currentPassword,
                new_password: newPassword
            })
        });

        const data = await response.json();

        if (data.success) {
            showMessage('password-success', data.message, 'success');
            e.target.reset();
        } else {
            showMessage('password-error', data.message);
        }
    } catch (error) {
        showMessage('password-error', 'Error changing password');
    }
});

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}
