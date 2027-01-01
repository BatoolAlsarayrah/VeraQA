<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "manage");

    $data = json_decode(file_get_contents("php://input"), true);

    $emails = $data["emails"] ?? [];
    $role = $data["role"] ?? "";

    $fields = [];

    if (!is_array($emails) || empty($emails)) {
        $fields["emails"] = "Enter at least one email address.";
    } else {
        foreach ($emails as $email) {
            if (!is_string($email) ||
                !filter_var(trim($email), FILTER_VALIDATE_EMAIL) ||
                strlen(trim($email)) > 255) {

                $fields["emails"] = "Enter valid email addresses.";
                break;
            }
        }
    }

    if (!in_array($role, ["qa-lead", "qa-engineer", "developer"], true)) {
        $fields["role"] = "Choose a valid role.";
    }

    if (!empty($fields)) {
        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            $fields
        );
    }

    $emails = array_unique(array_map(
        fn($email) => strtolower(trim($email)),
        $emails
    ));

    $pdo->beginTransaction();

    // Lock the project while creating invitations.
    $stmt = $pdo->prepare(
        "SELECT id FROM projects
         WHERE id = ?
         FOR UPDATE"
    );

    $stmt->execute([$projectId]);

    foreach ($emails as $email) {

        // Check whether the person is already a member.
        $stmt = $pdo->prepare(
            "SELECT u.id
             FROM users u
             JOIN project_members pm ON pm.user_id = u.id
             WHERE pm.project_id = ?
             AND u.email = ?"
        );

        $stmt->execute([$projectId, $email]);

        if ($stmt->fetch()) {
            $pdo->rollBack();

            api_error(
                "validation",
                "This person is already a project member.",
                422,
                ["emails" => "$email is already in the project."]
            );
        }

        // Prevent duplicate pending invitations.
        $stmt = $pdo->prepare(
            "SELECT id FROM invitations
             WHERE project_id = ?
             AND invited_email = ?
             AND status = 'pending'"
        );

        $stmt->execute([$projectId, $email]);

        if ($stmt->fetch()) {
            $pdo->rollBack();

            api_error(
                "validation",
                "An invitation already exists.",
                422,
                ["emails" => "$email already has a pending invitation."]
            );
        }

        // Generate a unique public invitation ID.
        $publicId = "inv-" . bin2hex(random_bytes(16));

        $stmt = $pdo->prepare(
            "INSERT INTO invitations
             (public_id, project_id, invited_email, role,
              invited_by, status, created_at)
             VALUES (?, ?, ?, ?, ?, 'pending', NOW())"
        );

        $stmt->execute([
            $publicId,
            $projectId,
            $email,
            $role,
            $_SESSION["user_id"]
        ]);
    }

    $pdo->commit();

    http_response_code(204);
    exit;

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Create invitation error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
