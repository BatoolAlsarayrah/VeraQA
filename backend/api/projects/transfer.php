<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $pdo->beginTransaction();

    // Lock the project during ownership transfer.
    $stmt = $pdo->prepare(
        "SELECT id FROM projects WHERE id = ? FOR UPDATE"
    );

    $stmt->execute([$projectId]);

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "owner");

    $currentUserId = $_SESSION["user_id"];

    $data = json_decode(file_get_contents("php://input"), true);

    $memberId = $data["memberId"] ?? null;

    // Validate the selected member.
    if (
        !is_string($memberId) ||
        !ctype_digit($memberId) ||
        (int) $memberId === (int) $currentUserId
    ) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Choose another member of the project.",
            422,
            ["memberId" => "Choose someone else who is already in this project."]
        );
    }

    // Verify that the selected person belongs to the project.
    $stmt = $pdo->prepare(
        "SELECT user_id
         FROM project_members
         WHERE project_id = ?
         AND user_id = ?
         FOR UPDATE"
    );

    $stmt->execute([$projectId, $memberId]);

    if (!$stmt->fetch()) {
        $pdo->rollBack();

        api_error(
            "validation",
            "The selected person is not a project member.",
            422,
            ["memberId" => "Choose someone else who is already in this project."]
        );
    }

    // Retrieve the required role IDs.
    $stmt = $pdo->prepare(
        "SELECT id FROM roles WHERE name = ?"
    );

    $stmt->execute(["Project Manager"]);
    $managerRoleId = $stmt->fetchColumn();

    $stmt->execute(["QA Lead"]);
    $qaLeadRoleId = $stmt->fetchColumn();

    if (!$managerRoleId || !$qaLeadRoleId) {
        throw new RuntimeException("Required roles are missing.");
    }

    // Change the current manager to QA Lead.
    $stmt = $pdo->prepare(
        "UPDATE project_members
         SET role_id = ?
         WHERE project_id = ?
         AND user_id = ?"
    );

    $stmt->execute([
        $qaLeadRoleId,
        $projectId,
        $currentUserId
    ]);

    // Promote the selected member to Project Manager.
    $stmt->execute([
        $managerRoleId,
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
        "Unable to transfer project ownership.",
        500
    );
}