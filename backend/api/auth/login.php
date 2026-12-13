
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

    $email = $data["email"] ?? null;
    $password = $data["password"] ?? null;

    // Validate input types.
    if (!is_string($email) || !is_string($password)) {
        api_error("validation", "Check the highlighted fields, then try again.", 422, [
            "email" => "Enter a valid email address.",
            "password" => "Enter your password."
        ]);
    }

    $email = trim($email);

    // Validate required fields.
    $fields = [];

    if ($email === "") {
        $fields["email"] = "Enter your email address.";
    }

    if ($password === "") {
        $fields["password"] = "Enter your password.";
    }

    if (!empty($fields)) {
        api_error("validation", "Check the highlighted fields, then try again.", 422, $fields);
    }

    // Find the user.
    $stmt = $pdo->prepare(
        "SELECT id, first_name, last_name, email, password_hash, session_version
        FROM users
        WHERE email = :email"
    );

    $stmt->execute(["email" => $email]);
    $user = $stmt->fetch();

    // Check credentials.
    if (!$user || !password_verify($password, $user["password_hash"])) {
        api_error(
            "invalid_credentials",
            "That email and password don't match. Check them, or reset your password.",
            422
        );
    }

    // Regenerate the session ID after successful login.
    session_regenerate_id(true);

    $_SESSION["user_id"] = (int) $user["id"];
    $_SESSION["session_version"] = (int) $user["session_version"];

    // Retrieve the user's project memberships.
    $stmt = $pdo->prepare(
        "SELECT
            p.id AS project_id,
            p.name AS project_name,
            r.name AS role_name
         FROM project_members pm
         INNER JOIN projects p ON p.id = pm.project_id
         INNER JOIN roles r ON r.id = pm.role_id
         WHERE pm.user_id = :user_id"
    );

    $stmt->execute(["user_id" => $user["id"]]);
    $membershipRows = $stmt->fetchAll();

    $memberships = [];

    // Convert database roles into API roles and capabilities.
    foreach ($membershipRows as $membership) {

        $roleName = strtolower($membership["role_name"]);

        switch ($roleName) {

            case "project manager":
                $role = "project-manager";
                $capabilities = [
                    "workspace", "upload", "approve", "edit",
                    "test", "trace", "manage", "owner", "fix"
                ];
                break;

            case "qa lead":
                $role = "qa-lead";
                $capabilities = [
                    "workspace", "upload", "approve", "edit",
                    "test", "trace", "manage"
                ];
                break;

            case "qa engineer":
                $role = "qa-engineer";
                $capabilities = [
                    "workspace", "edit", "test", "trace"
                ];
                break;

            case "developer":
                $role = "developer";
                $capabilities = ["fix"];
                break;

            default:
                continue 2;
        }

        $memberships[] = [
            "projectId" => (string) $membership["project_id"],
            "projectName" => $membership["project_name"],
            "role" => $role,
            "capabilities" => $capabilities
        ];
    }

    // Return the session response.
    json_response([
        "user" => [
        "id" => (string) $user["id"],
        "firstName" => $user["first_name"],
        "lastName" => $user["last_name"],
        "name" => $user["first_name"] . " " . $user["last_name"],
        "email" => $user["email"]
    ],
        "memberships" => $memberships
    ]);

} catch (Throwable $e) {

    error_log("Login error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
