<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";

/** @var string $invitationId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Retrieve and lock the invitation.
    $stmt = $pdo->prepare(
        "SELECT
            i.id,
            i.project_id,
            i.role,
            i.invited_by,
            p.name AS project_name,
            p.description,
            p.type,
            p.stage,
            u.first_name,
            u.last_name
         FROM invitations i
         JOIN projects p ON p.id = i.project_id
         JOIN users u ON u.email = i.invited_email
         WHERE i.public_id = ?
         AND u.id = ?
         AND i.status = 'pending'
         FOR UPDATE"
    );

    $stmt->execute([$invitationId, $userId]);

    $invitation = $stmt->fetch();

    if (!$invitation) {
        $pdo->rollBack();

        api_error("not_found", "Invitation not found.", 404);
    }

    // Convert the API role into the database role name.
    $roleName = match ($invitation["role"]) {
        "qa-lead" => "QA Lead",
        "qa-engineer" => "QA Engineer",
        "developer" => "Developer"
    };

    $stmt = $pdo->prepare(
        "SELECT id FROM roles WHERE name = ?"
    );

    $stmt->execute([$roleName]);

    $roleId = $stmt->fetchColumn();

    if (!$roleId) {
        throw new RuntimeException("Role not found.");
    }

    // Create the project membership.
    $stmt = $pdo->prepare(
        "INSERT INTO project_members
         (project_id, user_id, role_id, joined_at)
         VALUES (?, ?, ?, NOW())"
    );

    $stmt->execute([
        $invitation["project_id"],
        $userId,
        $roleId
    ]);

    // Mark the invitation as accepted.
    $stmt = $pdo->prepare(
        "UPDATE invitations
         SET status = 'accepted'
         WHERE id = ?"
    );

    $stmt->execute([$invitation["id"]]);

    // Notify the person who sent the invitation.
    $name = $invitation["first_name"] . " " .
            $invitation["last_name"];

    $stmt = $pdo->prepare(
        "INSERT INTO notifications
         (user_id, project_id, title, detail,
          actor_type, actor_id, target_type,
          target_id, is_read, created_at)
         VALUES (?, ?, ?, ?, 'person', ?,
                 'members', ?, 0, NOW())"
    );

    $stmt->execute([
        $invitation["invited_by"],
        $invitation["project_id"],
        "$name joined the project",
        "$name accepted your project invitation.",
        $userId,
        (string) $invitation["project_id"]
    ]);

    $pdo->commit();

    json_response([
        "id" => (string) $invitation["project_id"],
        "name" => $invitation["project_name"],
        "description" => $invitation["description"] ?? "",
        "role" => $invitation["role"],
        "stage" => $invitation["stage"],
        "solo" => $invitation["type"] === "solo"
    ]);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Accept invitation error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}