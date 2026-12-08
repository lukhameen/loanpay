<?php
require_once 'config.php';
requireLogin();

$db = Database::getInstance()->getConnection();
$action = $_GET['action'] ?? '';

// Get all loans (admin sees all, users see their own)
if ($action === 'list') {
    if (isAdmin()) {
        $stmt = $db->prepare("
            SELECT l.*, u.full_name, u.username, u.phone_number, u.email, u.address
            FROM loans l
            JOIN users u ON l.user_id = u.id
            ORDER BY l.created_at DESC
        ");
        $stmt->execute();
    } else {
        $stmt = $db->prepare("
            SELECT l.*, u.full_name, u.username
            FROM loans l
            JOIN users u ON l.user_id = u.id
            WHERE l.user_id = ?
            ORDER BY l.created_at DESC
        ");
        $stmt->execute([$_SESSION['user_id']]);
    }

    $loans = $stmt->fetchAll();
    jsonResponse(['success' => true, 'loans' => $loans]);
}

// Get single loan details
if ($action === 'get') {
    $loan_id = $_GET['id'] ?? 0;

    if (isAdmin()) {
        $stmt = $db->prepare("
            SELECT l.*, u.full_name, u.username, u.phone_number, u.email, u.address
            FROM loans l
            JOIN users u ON l.user_id = u.id
            WHERE l.id = ?
        ");
        $stmt->execute([$loan_id]);
    } else {
        $stmt = $db->prepare("
            SELECT l.*, u.full_name, u.username
            FROM loans l
            JOIN users u ON l.user_id = u.id
            WHERE l.id = ? AND l.user_id = ?
        ");
        $stmt->execute([$loan_id, $_SESSION['user_id']]);
    }

    $loan = $stmt->fetch();

    if ($loan) {
        // Get payment history
        $stmt = $db->prepare("
            SELECT p.*, u.full_name as approved_by_name
            FROM payments p
            LEFT JOIN users u ON p.approved_by = u.id
            WHERE p.loan_id = ?
            ORDER BY p.payment_date DESC
        ");
        $stmt->execute([$loan_id]);
        $payments = $stmt->fetchAll();

        jsonResponse(['success' => true, 'loan' => $loan, 'payments' => $payments]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Loan not found']);
    }
}

// Create new loan (admin only)
if ($action === 'create') {
    requireAdmin();

    $user_id = $_POST['user_id'] ?? 0;
    $amount = $_POST['amount'] ?? 0;

    if ($amount <= 0) {
        jsonResponse(['success' => false, 'message' => 'Invalid amount']);
    }

    $stmt = $db->prepare("
        INSERT INTO loans (user_id, total_amount, remaining_amount)
        VALUES (?, ?, ?)
    ");

    if ($stmt->execute([$user_id, $amount, $amount])) {
        jsonResponse(['success' => true, 'message' => 'Loan created successfully', 'loan_id' => $db->lastInsertId()]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to create loan']);
    }
}

// Update loan amount (admin only)
if ($action === 'update') {
    requireAdmin();

    $loan_id = $_POST['loan_id'] ?? 0;
    $new_amount = $_POST['amount'] ?? 0;

    if ($new_amount < 0) {
        jsonResponse(['success' => false, 'message' => 'Invalid amount']);
    }

    // Get current loan
    $stmt = $db->prepare("SELECT total_amount, remaining_amount FROM loans WHERE id = ?");
    $stmt->execute([$loan_id]);
    $loan = $stmt->fetch();

    if (!$loan) {
        jsonResponse(['success' => false, 'message' => 'Loan not found']);
    }

    // Calculate the difference and adjust remaining amount
    $difference = $new_amount - $loan['total_amount'];
    $new_remaining = $loan['remaining_amount'] + $difference;

    $stmt = $db->prepare("
        UPDATE loans
        SET total_amount = ?, remaining_amount = ?,
            status = CASE WHEN ? <= 0 THEN 'completed' ELSE status END
        WHERE id = ?
    ");

    if ($stmt->execute([$new_amount, $new_remaining, $new_remaining, $loan_id])) {
        jsonResponse(['success' => true, 'message' => 'Loan updated successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to update loan']);
    }
}

// Delete loan (admin only)
if ($action === 'delete') {
    requireAdmin();

    $loan_id = $_POST['loan_id'] ?? 0;

    $stmt = $db->prepare("DELETE FROM loans WHERE id = ?");

    if ($stmt->execute([$loan_id])) {
        jsonResponse(['success' => true, 'message' => 'Loan deleted successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to delete loan']);
    }
}

jsonResponse(['success' => false, 'message' => 'Invalid action']);
?>
