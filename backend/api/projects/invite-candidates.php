<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);
    require_capability($member, "manage");

    $stmt = $pdo->prepare("SELECT u.id, u.first_name, u.last_name, u.email
        FROM users u
        WHERE u.id <> ?
          AND NOT EXISTS (
            SELECT 1 FROM project_members pm
            WHERE pm.project_id = ? AND pm.user_id = u.id
          )
          AND NOT EXISTS (
            SELECT 1 FROM invitations i
            WHERE i.project_id = ?
              AND i.invited_email = u.email
              AND i.status = 'pending'
          )
        ORDER BY u.first_name, u.last_name, u.email");
    $stmt->execute([$_SESSION["user_id"], $projectId, $projectId]);

    $items = [];
    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            "id" => (string) $row["id"],
            "name" => trim($row["first_name"] . " " . $row["last_name"]),
            "email" => $row["email"]
        ];
    }

    json_response(["items" => $items]);
} catch (Throwable $e) {
    error_log("Invite candidates error: " . $e->getMessage());
    api_error("server_error", "Unable to retrieve VeraQA accounts.", 500);
}
