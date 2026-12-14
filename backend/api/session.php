<?php

require_once __DIR__ . "/bootstrap.php";
require_once __DIR__ . "/../config/database.php";

// Only allow GET requests.
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

// Check whether the user is signed in.
if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    // Retrieve the user.
    $stmt = $pdo->prepare(
        "SELECT id, first_name, last_name, email
         FROM users
         WHERE id = :user_id"
    );

    $stmt->execute(["user_id" => $_SESSION["user_id"]]);
    $user = $stmt->fetch();

    if (!$user) {
        session_unset();
        session_destroy();

        api_error("unauthorized", "You must be signed in.", 401);
    }

    // Retrieve project memberships.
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

    // Return the session information.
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

    error_log("Session error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}