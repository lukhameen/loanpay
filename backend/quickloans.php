<?php
require_once 'config.php';
requireAdmin();

$db = Database::getInstance()->getConnection();
$action = $_GET['action'] ?? '';

// Create quick loan
if ($action === 'create') {
    $name = $_POST['borrower_name'] ?? '';
    $phone = $_POST['phone_number'] ?? '';
    $address = $_POST['address'] ?? '';
    $amount = $_POST['amount'] ?? 0;
    $due_date = $_POST['due_date'] ?? null;
    $notes = $_POST['notes'] ?? '';

    if (empty($name) || $amount <= 0) {
        jsonResponse(['success' => false, 'message' => 'Name and amount are required']);
    }

    $stmt = $db->prepare("
        INSERT INTO quick_loans (borrower_name, phone_number, address, amount, remaining_amount, due_date, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    if ($stmt->execute([$name, $phone, $address, $amount, $amount, $due_date, $notes])) {
        jsonResponse(['success' => true, 'message' => 'Quick loan added successfully', 'loan_id' => $db->lastInsertId()]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to add quick loan']);
    }
}

// Get all quick loans
if ($action === 'list') {
    $filter = $_GET['filter'] ?? 'all'; // all, today, active, paid

    $query = "SELECT * FROM quick_loans WHERE 1=1";

    if ($filter === 'today') {
        $query .= " AND DATE(created_at) = CURDATE()";
    } elseif ($filter === 'active') {
        $query .= " AND status IN ('active', 'partial')";
    } elseif ($filter === 'paid') {
        $query .= " AND status = 'paid'";
    }

    $query .= " ORDER BY created_at DESC";

    $stmt = $db->prepare($query);
    $stmt->execute();
    $loans = $stmt->fetchAll();

    jsonResponse(['success' => true, 'loans' => $loans]);
}

// Get single quick loan with payment history
if ($action === 'get') {
    $loan_id = $_GET['id'] ?? 0;

    $stmt = $db->prepare("SELECT * FROM quick_loans WHERE id = ?");
    $stmt->execute([$loan_id]);
    $loan = $stmt->fetch();

    if ($loan) {
        // Get payment history
        $stmt = $db->prepare("
            SELECT * FROM quick_loan_payments
            WHERE quick_loan_id = ?
            ORDER BY payment_date DESC
        ");
        $stmt->execute([$loan_id]);
        $payments = $stmt->fetchAll();

        jsonResponse(['success' => true, 'loan' => $loan, 'payments' => $payments]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Loan not found']);
    }
}

// Mark as paid (full payment)
if ($action === 'mark_paid') {
    $loan_id = $_POST['loan_id'] ?? 0;
    $payment_notes = $_POST['notes'] ?? '';

    $db->beginTransaction();

    try {
        // Get loan details
        $stmt = $db->prepare("SELECT remaining_amount FROM quick_loans WHERE id = ?");
        $stmt->execute([$loan_id]);
        $loan = $stmt->fetch();

        if (!$loan) {
            $db->rollBack();
            jsonResponse(['success' => false, 'message' => 'Loan not found']);
        }

        // Record payment
        $stmt = $db->prepare("
            INSERT INTO quick_loan_payments (quick_loan_id, amount, notes)
            VALUES (?, ?, ?)
        ");
        $stmt->execute([$loan_id, $loan['remaining_amount'], $payment_notes]);

        // Update loan status
        $stmt = $db->prepare("
            UPDATE quick_loans
            SET remaining_amount = 0, status = 'paid'
            WHERE id = ?
        ");
        $stmt->execute([$loan_id]);

        $db->commit();
        jsonResponse(['success' => true, 'message' => 'Loan marked as paid']);

    } catch (Exception $e) {
        $db->rollBack();
        jsonResponse(['success' => false, 'message' => 'Failed to mark as paid']);
    }
}

// Record partial payment
if ($action === 'partial_payment') {
    $loan_id = $_POST['loan_id'] ?? 0;
    $amount = $_POST['amount'] ?? 0;
    $payment_notes = $_POST['notes'] ?? '';

    if ($amount <= 0) {
        jsonResponse(['success' => false, 'message' => 'Invalid payment amount']);
    }

    $db->beginTransaction();

    try {
        // Get loan details
        $stmt = $db->prepare("SELECT remaining_amount FROM quick_loans WHERE id = ?");
        $stmt->execute([$loan_id]);
        $loan = $stmt->fetch();

        if (!$loan) {
            $db->rollBack();
            jsonResponse(['success' => false, 'message' => 'Loan not found']);
        }

        if ($amount > $loan['remaining_amount']) {
            $db->rollBack();
            jsonResponse(['success' => false, 'message' => 'Payment amount exceeds remaining balance']);
        }

        // Record payment
        $stmt = $db->prepare("
            INSERT INTO quick_loan_payments (quick_loan_id, amount, notes)
            VALUES (?, ?, ?)
        ");
        $stmt->execute([$loan_id, $amount, $payment_notes]);

        // Update loan remaining amount
        $new_remaining = $loan['remaining_amount'] - $amount;
        $new_status = $new_remaining <= 0 ? 'paid' : 'partial';

        $stmt = $db->prepare("
            UPDATE quick_loans
            SET remaining_amount = ?, status = ?
            WHERE id = ?
        ");
        $stmt->execute([$new_remaining, $new_status, $loan_id]);

        $db->commit();
        jsonResponse(['success' => true, 'message' => 'Payment recorded successfully']);

    } catch (Exception $e) {
        $db->rollBack();
        jsonResponse(['success' => false, 'message' => 'Failed to record payment']);
    }
}

// Delete quick loan
if ($action === 'delete') {
    $loan_id = $_POST['loan_id'] ?? 0;

    $stmt = $db->prepare("DELETE FROM quick_loans WHERE id = ?");

    if ($stmt->execute([$loan_id])) {
        jsonResponse(['success' => true, 'message' => 'Quick loan deleted successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to delete loan']);
    }
}

jsonResponse(['success' => false, 'message' => 'Invalid action']);
?>
