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

    // Retrieve pending invitations sent to the user's email.
    $stmt = $pdo->prepare(
        "SELECT
            i.public_id,
            i.role,
            i.created_at,
            p.id AS project_id,
            p.name AS project_name,
            p.description,
            u.id AS inviter_id,
            u.first_name,
            u.last_name
         FROM invitations i
         INNER JOIN projects p ON p.id = i.project_id
         INNER JOIN users u ON u.id = i.invited_by
         WHERE i.invited_email = (
             SELECT email FROM users WHERE id = :user_id
         )
         AND i.status = 'pending'"
    );

    $stmt->execute(["user_id" => $_SESSION["user_id"]]);

    $rows = $stmt->fetchAll();

    $invitations = [];

    foreach ($rows as $row) {

        $invitations[] = [
            "id" => $row["public_id"],
            "project" => [
                "id" => (string) $row["project_id"],
                "name" => $row["project_name"],
                "description" => $row["description"] ?? ""
            ],
            "role" => $row["role"],
            "invitedBy" => [
                "id" => (string) $row["inviter_id"],
                "name" => $row["first_name"] . " " . $row["last_name"]
            ],
            "at" => date(DATE_ATOM, strtotime($row["created_at"]))
        ];
    }

    json_response([
        "items" => $invitations
    ]);

} catch (Throwable $e) {

    error_log("Invitations error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}