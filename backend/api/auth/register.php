
<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";

// Only allow POST requests.
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

try {

    // Read JSON request body.
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        api_error("validation", "Check the highlighted fields, then try again.", 422);
    }

    // Extract submitted values.
    $firstName = $data["firstName"] ?? null;
    $lastName = $data["lastName"] ?? null;
    $email = $data["email"] ?? null;
    $password = $data["password"] ?? null;

    // Validate input types.
    $fields = [];

    if (!is_string($firstName)) {
        $fields["firstName"] = "Enter your first name.";
    }

    if (!is_string($lastName)) {
        $fields["lastName"] = "Enter your last name.";
    }

    if (!is_string($email)) {
        $fields["email"] = "Enter a valid email address.";
    }

    if (!is_string($password)) {
        $fields["password"] = "Enter a valid password.";
    }

    if (!empty($fields)) {
        api_error("validation", "Check the highlighted fields, then try again.", 422, $fields);
    }

    // Trim text fields.
    $firstName = trim($firstName);
    $lastName = trim($lastName);
    $email = trim($email);

    // Validate required fields.
    $fields = [];

    if ($firstName === "") {
        $fields["firstName"] = "Enter your first name.";
    }

    if ($lastName === "") {
        $fields["lastName"] = "Enter your last name.";
    }

    if ($email === "") {
        $fields["email"] = "Enter your email address.";
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $fields["email"] = "Enter a valid email address.";
    } elseif (strlen($email) > 255) {
        $fields["email"] = "Email must not exceed 255 characters.";
    }

    if (strlen($firstName) > 50) {
        $fields["firstName"] = "First name must not exceed 50 characters.";
    }

    if (strlen($lastName) > 50) {
        $fields["lastName"] = "Last name must not exceed 50 characters.";
    }

    // API password rule: at least 8 characters and one number.
    if (strlen($password) < 8 || !preg_match('/[0-9]/', $password)) {
        $fields["password"] = "Password must have at least 8 characters and contain a number.";
    }

    if (!empty($fields)) {
        api_error("validation", "Check the highlighted fields, then try again.", 422, $fields);
    }

    // Check whether the email is already registered.
    $stmt = $pdo->prepare(
        "SELECT id FROM users WHERE email = :email"
    );

    $stmt->execute(["email" => $email]);

    if ($stmt->fetch()) {
        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            ["email" => "An account with this email already exists. Sign in instead."]
        );
    }
    

    // Hash the password.
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    // Insert the new user.
    $stmt = $pdo->prepare(
        "INSERT INTO users (first_name, last_name, email, password_hash)
         VALUES (:first_name, :last_name, :email, :password_hash)"
    );

    $stmt->execute([
        "first_name" => $firstName,
        "last_name" => $lastName,
        "email" => $email,
        "password_hash" => $passwordHash
    ]);

    $userId = (int) $pdo->lastInsertId();

    // Create a session for the new user.
    session_regenerate_id(true);

    $_SESSION["user_id"] = $userId;
    $_SESSION["session_version"] = 0;
    // Registration starts with no project memberships.
    json_response([
        "user" => [
            "id" => (string) $userId,
            "name" => $firstName . " " . $lastName,
            "firstName" => $firstName,
            "lastName" => $lastName,
            "email" => $email
        ],
        "memberships" => []
    ], 201);

} catch (PDOException $e) {

    // Handle a duplicate email caused by a concurrent registration.
    if ($e->getCode() === "23000") {
        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            ["email" => "An account with this email already exists. Sign in instead."]
        );
    }

    error_log("Registration database error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);

} catch (Throwable $e) {

    error_log("Registration error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
