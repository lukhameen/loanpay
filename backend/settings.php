<?php
require_once 'config.php';
requireLogin();

$db = Database::getInstance()->getConnection();
$action = $_GET['action'] ?? '';

// Get all settings
if ($action === 'get') {
    $stmt = $db->prepare("SELECT setting_key, setting_value FROM settings");
    $stmt->execute();

    $settings = [];
    while ($row = $stmt->fetch()) {
        $settings[$row['setting_key']] = $row['setting_value'];
    }

    jsonResponse(['success' => true, 'settings' => $settings]);
}

// Update settings (admin only)
if ($action === 'update') {
    requireAdmin();

    $setting_key = $_POST['setting_key'] ?? '';
    $setting_value = $_POST['setting_value'] ?? '';

    if (empty($setting_key)) {
        jsonResponse(['success' => false, 'message' => 'Setting key is required']);
    }

    $stmt = $db->prepare("
        INSERT INTO settings (setting_key, setting_value)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE setting_value = ?
    ");

    if ($stmt->execute([$setting_key, $setting_value, $setting_value])) {
        jsonResponse(['success' => true, 'message' => 'Setting updated successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to update setting']);
    }
}

// Get motivational quotes
if ($action === 'quotes') {
    // Check if quotes are enabled
    $stmt = $db->prepare("SELECT setting_value FROM settings WHERE setting_key = 'motivational_quotes_enabled'");
    $stmt->execute();
    $enabled = $stmt->fetchColumn();

    if ($enabled === 'true') {
        $stmt = $db->prepare("SELECT * FROM motivational_quotes WHERE is_active = 1 ORDER BY RAND() LIMIT 1");
        $stmt->execute();
        $quote = $stmt->fetch();

        jsonResponse(['success' => true, 'enabled' => true, 'quote' => $quote]);
    } else {
        jsonResponse(['success' => true, 'enabled' => false]);
    }
}

// Get all quotes (admin)
if ($action === 'quotes_list') {
    requireAdmin();

    $stmt = $db->prepare("SELECT * FROM motivational_quotes ORDER BY created_at DESC");
    $stmt->execute();

    $quotes = $stmt->fetchAll();
    jsonResponse(['success' => true, 'quotes' => $quotes]);
}

// Add quote (admin)
if ($action === 'add_quote') {
    requireAdmin();

    $quote = $_POST['quote'] ?? '';
    $author = $_POST['author'] ?? 'Anonymous';

    if (empty($quote)) {
        jsonResponse(['success' => false, 'message' => 'Quote text is required']);
    }

    $stmt = $db->prepare("INSERT INTO motivational_quotes (quote, author) VALUES (?, ?)");

    if ($stmt->execute([$quote, $author])) {
        jsonResponse(['success' => true, 'message' => 'Quote added successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to add quote']);
    }
}

// Toggle quote status (admin)
if ($action === 'toggle_quote') {
    requireAdmin();

    $quote_id = $_POST['quote_id'] ?? 0;

    $stmt = $db->prepare("UPDATE motivational_quotes SET is_active = NOT is_active WHERE id = ?");

    if ($stmt->execute([$quote_id])) {
        jsonResponse(['success' => true, 'message' => 'Quote status updated']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to update quote']);
    }
}

// Delete quote (admin)
if ($action === 'delete_quote') {
    requireAdmin();

    $quote_id = $_POST['quote_id'] ?? 0;

    $stmt = $db->prepare("DELETE FROM motivational_quotes WHERE id = ?");

    if ($stmt->execute([$quote_id])) {
        jsonResponse(['success' => true, 'message' => 'Quote deleted successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to delete quote']);
    }
}

jsonResponse(['success' => false, 'message' => 'Invalid action']);
?>
