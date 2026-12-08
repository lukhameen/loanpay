<?php
require_once 'config.php';
requireLogin();

$db = Database::getInstance()->getConnection();
$action = $_GET['action'] ?? '';

// Submit payment (users)
if ($action === 'submit') {
    $loan_id = $_POST['loan_id'] ?? 0;
    $amount = $_POST['amount'] ?? 0;
    $notes = $_POST['notes'] ?? '';

    if ($amount <= 0) {
        jsonResponse(['success' => false, 'message' => 'Invalid payment amount']);
    }

    // Verify loan belongs to user (unless admin)
    if (!isAdmin()) {
        $stmt = $db->prepare("SELECT id FROM loans WHERE id = ? AND user_id = ?");
        $stmt->execute([$loan_id, $_SESSION['user_id']]);
        if (!$stmt->fetch()) {
            jsonResponse(['success' => false, 'message' => 'Loan not found']);
        }
    }

    $stmt = $db->prepare("
        INSERT INTO payments (loan_id, user_id, amount, notes)
        VALUES (?, ?, ?, ?)
    ");

    if ($stmt->execute([$loan_id, $_SESSION['user_id'], $amount, $notes])) {
        jsonResponse(['success' => true, 'message' => 'Payment submitted for approval']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to submit payment']);
    }
}

// Get pending payments (admin)
if ($action === 'pending') {
    requireAdmin();

    $stmt = $db->prepare("
        SELECT p.*, l.total_amount, l.remaining_amount, u.full_name, u.username
        FROM payments p
        JOIN loans l ON p.loan_id = l.id
        JOIN users u ON p.user_id = u.id
        WHERE p.status = 'pending'
        ORDER BY p.payment_date ASC
    ");
    $stmt->execute();

    $payments = $stmt->fetchAll();
    jsonResponse(['success' => true, 'payments' => $payments]);
}

// Get all payments
if ($action === 'list') {
    if (isAdmin()) {
        $stmt = $db->prepare("
            SELECT p.*, l.total_amount, l.remaining_amount, u.full_name, u.username,
                   a.full_name as approved_by_name
            FROM payments p
            JOIN loans l ON p.loan_id = l.id
            JOIN users u ON p.user_id = u.id
            LEFT JOIN users a ON p.approved_by = a.id
            ORDER BY p.payment_date DESC
            LIMIT 100
        ");
        $stmt->execute();
    } else {
        $stmt = $db->prepare("
            SELECT p.*, l.total_amount, l.remaining_amount,
                   a.full_name as approved_by_name
            FROM payments p
            JOIN loans l ON p.loan_id = l.id
            LEFT JOIN users a ON p.approved_by = a.id
            WHERE p.user_id = ?
            ORDER BY p.payment_date DESC
        ");
        $stmt->execute([$_SESSION['user_id']]);
    }

    $payments = $stmt->fetchAll();
    jsonResponse(['success' => true, 'payments' => $payments]);
}

// Approve payment (admin)
if ($action === 'approve') {
    requireAdmin();

    $payment_id = $_POST['payment_id'] ?? 0;

    $db->beginTransaction();

    try {
        // Get payment details
        $stmt = $db->prepare("SELECT loan_id, amount FROM payments WHERE id = ? AND status = 'pending'");
        $stmt->execute([$payment_id]);
        $payment = $stmt->fetch();

        if (!$payment) {
            $db->rollBack();
            jsonResponse(['success' => false, 'message' => 'Payment not found or already processed']);
        }

        // Update payment status
        $stmt = $db->prepare("
            UPDATE payments
            SET status = 'approved', approved_by = ?, approved_at = NOW()
            WHERE id = ?
        ");
        $stmt->execute([$_SESSION['user_id'], $payment_id]);

        // Update loan remaining amount
        $stmt = $db->prepare("
            UPDATE loans
            SET remaining_amount = remaining_amount - ?,
                status = CASE WHEN (remaining_amount - ?) <= 0 THEN 'completed' ELSE status END
            WHERE id = ?
        ");
        $stmt->execute([$payment['amount'], $payment['amount'], $payment['loan_id']]);

        $db->commit();
        jsonResponse(['success' => true, 'message' => 'Payment approved successfully']);

    } catch (Exception $e) {
        $db->rollBack();
        jsonResponse(['success' => false, 'message' => 'Failed to approve payment']);
    }
}

// Reject payment (admin)
if ($action === 'reject') {
    requireAdmin();

    $payment_id = $_POST['payment_id'] ?? 0;

    $stmt = $db->prepare("
        UPDATE payments
        SET status = 'rejected', approved_by = ?, approved_at = NOW()
        WHERE id = ? AND status = 'pending'
    ");

    if ($stmt->execute([$_SESSION['user_id'], $payment_id])) {
        jsonResponse(['success' => true, 'message' => 'Payment rejected']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to reject payment']);
    }
}

jsonResponse(['success' => false, 'message' => 'Invalid action']);
?>
