<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string $memberId */

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $pdo->beginTransaction();

    // Lock the project during role changes.
    $stmt = $pdo->prepare(
        "SELECT id FROM projects WHERE id = ? FOR UPDATE"
    );
    $stmt->execute([$projectId]);

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "manage");

    $data = json_decode(file_get_contents("php://input"), true);
    $role = $data["role"] ?? "";

    $allowedRoles = [
        "qa-lead",
        "qa-engineer",
        "developer"
    ];

    if (!in_array($role, $allowedRoles, true)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Choose a valid role.",
            422,
            ["role" => "Choose a valid role."]
        );
    }

    // Find the target member.
    $stmt = $pdo->prepare(
        "SELECT pm.user_id, r.name AS role_name
         FROM project_members pm
         JOIN roles r ON r.id = pm.role_id
         WHERE pm.project_id = ?
         AND pm.user_id = ?
         FOR UPDATE"
    );

    $stmt->execute([$projectId, $memberId]);
    $target = $stmt->fetch();

    if (!$target) {
        $pdo->rollBack();

        api_error(
            "not_found",
            "Project member not found.",
            404
        );
    }

    $targetRole = str_replace(
        " ",
        "-",
        strtolower($target["role_name"])
    );

    // Prevent changing the project manager's role.
    if ($targetRole === "project-manager") {
        $pdo->rollBack();

        api_error(
            "validation",
            "Use Change project manager to change this role.",
            422
        );
    }

    // Prevent changing your own role.
    if ((string) $target["user_id"] ===
        (string) $_SESSION["user_id"]) {

        $pdo->rollBack();

        api_error(
            "validation",
            "You cannot change your own role.",
            422
        );
    }

    // Find the new role ID.
    $stmt = $pdo->prepare(
        "SELECT id FROM roles
         WHERE LOWER(REPLACE(name, ' ', '-')) = ?"
    );

    $stmt->execute([$role]);
    $roleId = $stmt->fetchColumn();

    if (!$roleId) {
        throw new RuntimeException("Role is missing.");
    }

    // Update the membership.
    $stmt = $pdo->prepare(
        "UPDATE project_members
         SET role_id = ?
         WHERE project_id = ?
         AND user_id = ?"
    );

    $stmt->execute([
        $roleId,
        $projectId,
        $memberId
    ]);

    $pdo->commit();

    http_response_code(204);
    exit;

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to update the member's role.",
        500
    );
}