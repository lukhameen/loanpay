// ============================================
// QUICK LOAN FUNCTIONS
// ============================================

async function loadQuickLoans() {
    try {
        const response = await fetch(`${API_BASE}/quickloans.php?action=list&filter=today`);
        const data = await response.json();

        if (data.success) {
            displayQuickLoans(data.loans);
        }
    } catch (error) {
        console.error('Error loading quick loans:', error);
    }
}

function displayQuickLoans(loans) {
    const container = document.getElementById('quickloans-list');

    if (loans.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No quick loans added today</p>';
        return;
    }

    let html = '';

    loans.forEach(loan => {
        const isOverdue = loan.due_date && new Date(loan.due_date) < new Date() && loan.status !== 'paid';
        const progress = ((parseFloat(loan.amount) - parseFloat(loan.remaining_amount)) / parseFloat(loan.amount)) * 100;

        html += '<div class="card ' + (isOverdue ? 'neon-border' : '') + '" style="margin-bottom: 15px; padding: 20px;">';
        html += '<div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px;">';
        html += '<div style="flex: 1;">';
        html += '<h3 style="margin-bottom: 5px; font-size: 20px;">' + escapeHtml(loan.borrower_name) + '</h3>';
        html += '<div style="color: var(--text-secondary); font-size: 14px; margin-bottom: 10px;">';
        html += (loan.phone_number ? '📞 ' + escapeHtml(loan.phone_number) : '');
        html += (loan.due_date ? ' | 📅 Due: ' + formatDate(loan.due_date).split(',')[0] : '');
        html += '</div>';
        if (loan.address) html += '<div style="color: var(--text-secondary); font-size: 13px;">📍 ' + escapeHtml(loan.address) + '</div>';
        if (loan.notes) html += '<div style="color: var(--purple-light); font-size: 13px; margin-top: 5px;">💬 ' + escapeHtml(loan.notes) + '</div>';
        html += '</div>';
        html += '<div style="text-align: right;">';
        html += '<span class="badge badge-' + loan.status + '">' + loan.status + '</span>';
        if (isOverdue) html += '<div style="color: var(--danger); font-size: 12px; margin-top: 5px;">⚠️ OVERDUE</div>';
        html += '</div></div>';

        html += '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 15px; margin-bottom: 15px;">';
        html += '<div><div style="color: var(--text-secondary); font-size: 12px;">Total Amount</div>';
        html += '<div style="font-size: 18px; font-weight: 600; color: var(--purple-light);">' + formatCurrency(loan.amount) + '</div></div>';
        html += '<div><div style="color: var(--text-secondary); font-size: 12px;">Paid</div>';
        html += '<div style="font-size: 18px; font-weight: 600; color: var(--success);">' + formatCurrency(parseFloat(loan.amount) - parseFloat(loan.remaining_amount)) + '</div></div>';
        html += '<div><div style="color: var(--text-secondary); font-size: 12px;">Remaining</div>';
        html += '<div style="font-size: 18px; font-weight: 600; color: var(--warning);">' + formatCurrency(loan.remaining_amount) + '</div></div>';
        html += '</div>';

        if (loan.status !== 'paid') {
            html += '<div style="background: var(--tertiary-dark); border-radius: 8px; height: 8px; overflow: hidden; margin-bottom: 15px;">';
            html += '<div style="background: linear-gradient(135deg, var(--purple-neon) 0%, var(--pink-neon) 100%); height: 100%; width: ' + progress + '%; transition: width 0.3s ease;"></div>';
            html += '</div>';
        }

        html += '<div class="action-buttons" style="margin-top: 15px;">';
        if (loan.status !== 'paid') {
            html += '<button class="btn btn-success btn-sm" onclick="markQuickLoanPaid(' + loan.id + ')">✓ Mark as Paid</button>';
            html += '<button class="btn btn-secondary btn-sm" onclick="recordPartialPayment(' + loan.id + ',' + loan.remaining_amount + ')">Partial Payment</button>';
        }
        html += '<button class="btn btn-secondary btn-sm" onclick="viewQuickLoanDetails(' + loan.id + ')">👁️ View Info</button>';
        html += '<button class="btn btn-danger btn-sm" onclick="deleteQuickLoan(' + loan.id + ')">Delete</button>';
        html += '</div></div>';
    });

    container.innerHTML = html;
}

// Quick loan form submission
document.getElementById('quickloan-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = {
        borrower_name: document.getElementById('ql-name').value,
        phone_number: document.getElementById('ql-phone').value,
        address: document.getElementById('ql-address').value,
        amount: document.getElementById('ql-amount').value,
        due_date: document.getElementById('ql-duedate').value || null,
        notes: document.getElementById('ql-notes').value
    };

    try {
        const response = await fetch(`${API_BASE}/quickloans.php?action=create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams(formData)
        });

        const data = await response.json();

        if (data.success) {
            showMessage('quickloan-success', data.message, 'success');
            e.target.reset();
            loadQuickLoans();
        } else {
            showMessage('quickloan-error', data.message);
        }
    } catch (error) {
        showMessage('quickloan-error', 'Error adding quick loan');
    }
});

async function markQuickLoanPaid(loanId) {
    const notes = prompt('Payment notes (optional):');
    if (notes === null) return;

    try {
        const response = await fetch(`${API_BASE}/quickloans.php?action=mark_paid`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ loan_id: loanId, notes: notes || '' })
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Loan marked as paid!');
            loadQuickLoans();
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error marking loan as paid');
    }
}

async function recordPartialPayment(loanId, maxAmount) {
    const amount = prompt('Enter payment amount (Max: ' + formatCurrency(maxAmount) + '):');
    if (!amount || amount === null) return;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
        alert('Invalid amount');
        return;
    }

    const notes = prompt('Payment notes (optional):');
    if (notes === null) return;

    try {
        const response = await fetch(`${API_BASE}/quickloans.php?action=partial_payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                loan_id: loanId,
                amount: parsedAmount,
                notes: notes || ''
            })
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Payment recorded!');
            loadQuickLoans();
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error recording payment');
    }
}

async function viewQuickLoanDetails(loanId) {
    try {
        const response = await fetch(`${API_BASE}/quickloans.php?action=get&id=${loanId}`);
        const data = await response.json();

        if (data.success) {
            const loan = data.loan;
            const payments = data.payments;

            let info = '\n';
            info += '═══════════════════════════════════════\n';
            info += '📋 BORROWER INFORMATION\n';
            info += '═══════════════════════════════════════\n';
            info += 'Name: ' + loan.borrower_name + '\n';
            info += 'Phone: ' + (loan.phone_number || 'N/A') + '\n';
            info += 'Address: ' + (loan.address || 'N/A') + '\n\n';
            info += '💰 LOAN DETAILS\n';
            info += '═══════════════════════════════════════\n';
            info += 'Total Amount: ' + formatCurrency(loan.amount) + '\n';
            info += 'Paid: ' + formatCurrency(parseFloat(loan.amount) - parseFloat(loan.remaining_amount)) + '\n';
            info += 'Remaining: ' + formatCurrency(loan.remaining_amount) + '\n';
            info += 'Status: ' + loan.status.toUpperCase() + '\n';
            info += 'Due Date: ' + (loan.due_date ? new Date(loan.due_date).toLocaleDateString() : 'N/A') + '\n';
            info += 'Created: ' + formatDate(loan.created_at) + '\n\n';
            info += 'Notes: ' + (loan.notes || 'N/A') + '\n';

            if (payments.length > 0) {
                info += '\n📝 PAYMENT HISTORY (' + payments.length + ' payments)\n';
                info += '═══════════════════════════════════════\n';
                payments.forEach((p, i) => {
                    info += '\n' + (i + 1) + '. ' + formatCurrency(p.amount) + ' - ' + formatDate(p.payment_date);
                    if (p.notes) info += '\n   Note: ' + p.notes;
                });
            }

            alert(info);
        }
    } catch (error) {
        alert('Error loading loan details');
    }
}

async function deleteQuickLoan(loanId) {
    if (!confirm('Are you sure you want to delete this quick loan? This will also delete all payment records.')) return;

    try {
        const response = await fetch(`${API_BASE}/quickloans.php?action=delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ loan_id: loanId })
        });

        const data = await response.json();

        if (data.success) {
            loadQuickLoans();
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error deleting loan');
    }
}
