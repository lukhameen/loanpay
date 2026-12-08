<?php
require_once 'config.php';
requireLogin();

$db = Database::getInstance()->getConnection();
$action = $_GET['action'] ?? '';

// Get all users (admin only)
if ($action === 'list') {
    requireAdmin();

    $stmt = $db->prepare("
        SELECT id, username, email, full_name, phone_number, address, role, created_at
        FROM users
        ORDER BY created_at DESC
    ");
    $stmt->execute();

    $users = $stmt->fetchAll();
    jsonResponse(['success' => true, 'users' => $users]);
}

// Get user profile
if ($action === 'profile') {
    $user_id = isAdmin() ? ($_GET['id'] ?? $_SESSION['user_id']) : $_SESSION['user_id'];

    $stmt = $db->prepare("
        SELECT id, username, email, full_name, phone_number, address, role, created_at
        FROM users
        WHERE id = ?
    ");
    $stmt->execute([$user_id]);

    $user = $stmt->fetch();

    if ($user) {
        jsonResponse(['success' => true, 'user' => $user]);
    } else {
        jsonResponse(['success' => false, 'message' => 'User not found']);
    }
}

// Create new user (admin only)
if ($action === 'create') {
    requireAdmin();

    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';
    $full_name = $_POST['full_name'] ?? '';
    $email = $_POST['email'] ?? '';
    $phone_number = $_POST['phone_number'] ?? '';
    $address = $_POST['address'] ?? '';
    $role = $_POST['role'] ?? 'user';

    if (empty($username) || empty($password) || empty($full_name)) {
        jsonResponse(['success' => false, 'message' => 'Username, password, and full name are required']);
    }

    $hashed_password = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $db->prepare("
        INSERT INTO users (username, password, email, full_name, phone_number, address, role)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    try {
        if ($stmt->execute([$username, $hashed_password, $email, $full_name, $phone_number, $address, $role])) {
            jsonResponse(['success' => true, 'message' => 'User created successfully', 'user_id' => $db->lastInsertId()]);
        }
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) {
            jsonResponse(['success' => false, 'message' => 'Username already exists']);
        }
        jsonResponse(['success' => false, 'message' => 'Failed to create user']);
    }
}

// Update user
if ($action === 'update') {
    $user_id = $_POST['user_id'] ?? $_SESSION['user_id'];

    // Users can only update their own profile, admins can update anyone
    if (!isAdmin() && $user_id != $_SESSION['user_id']) {
        jsonResponse(['success' => false, 'message' => 'Unauthorized']);
    }

    $full_name = $_POST['full_name'] ?? '';
    $email = $_POST['email'] ?? '';
    $phone_number = $_POST['phone_number'] ?? '';
    $address = $_POST['address'] ?? '';

    if (empty($full_name)) {
        jsonResponse(['success' => false, 'message' => 'Full name is required']);
    }

    $stmt = $db->prepare("
        UPDATE users
        SET full_name = ?, email = ?, phone_number = ?, address = ?
        WHERE id = ?
    ");

    if ($stmt->execute([$full_name, $email, $phone_number, $address, $user_id])) {
        jsonResponse(['success' => true, 'message' => 'Profile updated successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to update profile']);
    }
}

// Change password
if ($action === 'change_password') {
    $user_id = $_POST['user_id'] ?? $_SESSION['user_id'];

    // Users can only change their own password, admins can change anyone's
    if (!isAdmin() && $user_id != $_SESSION['user_id']) {
        jsonResponse(['success' => false, 'message' => 'Unauthorized']);
    }

    $old_password = $_POST['old_password'] ?? '';
    $new_password = $_POST['new_password'] ?? '';

    if (empty($new_password)) {
        jsonResponse(['success' => false, 'message' => 'New password is required']);
    }

    // Verify old password for non-admin users
    if (!isAdmin()) {
        $stmt = $db->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        $user = $stmt->fetch();

        if (!password_verify($old_password, $user['password'])) {
            jsonResponse(['success' => false, 'message' => 'Current password is incorrect']);
        }
    }

    $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);

    $stmt = $db->prepare("UPDATE users SET password = ? WHERE id = ?");

    if ($stmt->execute([$hashed_password, $user_id])) {
        jsonResponse(['success' => true, 'message' => 'Password changed successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to change password']);
    }
}

// Delete user (admin only)
if ($action === 'delete') {
    requireAdmin();

    $user_id = $_POST['user_id'] ?? 0;

    if ($user_id == $_SESSION['user_id']) {
        jsonResponse(['success' => false, 'message' => 'Cannot delete your own account']);
    }

    $stmt = $db->prepare("DELETE FROM users WHERE id = ? AND role != 'admin'");

    if ($stmt->execute([$user_id])) {
        jsonResponse(['success' => true, 'message' => 'User deleted successfully']);
    } else {
        jsonResponse(['success' => false, 'message' => 'Failed to delete user']);
    }
}

jsonResponse(['success' => false, 'message' => 'Invalid action']);
?>
