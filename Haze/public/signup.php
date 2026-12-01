<?php
// Include your database connection
require_once 'db_connect.php';

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    // Get email and password from form safely
    $email = trim($_POST['email'] ?? '');
    $password = trim($_POST['password'] ?? '');

    // Basic validation
    if ($email === '' || $password === '') {
        echo "⚠️ Please fill in both email and password.";
        exit;
    }

    // Hash the password before storing
    $hashed_password = password_hash($password, PASSWORD_DEFAULT);

    // Prepare an INSERT query with placeholders
    $stmt = $conn->prepare("INSERT INTO users (email, password) VALUES (?, ?)");
    if (!$stmt) {
        echo "❌ Database error (prepare failed).";
        exit;
    }

    // Bind parameters (s = string, s = string)
    $stmt->bind_param("ss", $email, $hashed_password);

    // Execute and check result
    if ($stmt->execute()) {
        echo "✅ Sign up successful!";
    } else {
        if ($conn->errno === 1062) {
            // Duplicate email error (unique constraint)
            echo "⚠️ This email is already registered.";
        } else {
            echo "❌ Error occurred, please try again.";
            // Debugging only during development:
            // echo "Debug: " . $stmt->error;
        }
    }

    // Close resources
    $stmt->close();
    $conn->close();
}
?>
