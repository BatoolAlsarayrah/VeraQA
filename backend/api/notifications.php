<?php

require_once __DIR__ . "/bootstrap.php";
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/permissions.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    $userId = $_SESSION["user_id"];

    $projectId = $_GET["projectId"] ?? null;
    $unread = ($_GET["unread"] ?? "") === "true";

    // Verify membership when filtering by project.
    if ($projectId !== null) {

        if (!is_string($projectId) ||
            !preg_match('/^[1-9][0-9]*$/', $projectId)) {
            api_error("not_found", "Project not found.", 404);
        }

        require_project_member($pdo, $projectId);
    }

    $sql = "SELECT
                n.id,
                n.project_id,
                n.title,
                n.detail,
                n.actor_type,
                n.actor_id,
                n.target_type,
                n.target_id,
                n.is_read,
                n.created_at,
                u.first_name,
                u.last_name
            FROM notifications n
            LEFT JOIN users u
                ON u.id = n.actor_id
                AND n.actor_type = 'person'
            WHERE n.user_id = ?";

    $params = [$userId];

    // Optional project filter.
    if ($projectId !== null) {
        $sql .= " AND n.project_id = ?";
        $params[] = $projectId;
    }

    // Optional unread filter.
    if ($unread) {
        $sql .= " AND n.is_read = 0";
    }

    $sql .= " ORDER BY n.created_at DESC, n.id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $notifications = [];

    foreach ($stmt->fetchAll() as $row) {

        // Build the actor object.
        if ($row["actor_type"] === "ai") {

            $actor = [
                "type" => "ai"
            ];

        } else {

            $actor = [
                "type" => "person",
                "id" => (string) $row["actor_id"],
                "name" => trim(
                    $row["first_name"] . " " .
                    $row["last_name"]
                )
            ];
        }

        // Build the notification target.
        $target = [
            "type" => $row["target_type"],
            "id" => $row["target_id"] !== null
                ? (string) $row["target_id"]
                : null
        ];

        // Convert the database timestamp to UTC.
        $date = new DateTime(
            $row["created_at"],
            new DateTimeZone("Asia/Amman")
        );

        $date->setTimezone(new DateTimeZone("UTC"));

        $notifications[] = [
            "id" => (string) $row["id"],
            "projectId" => (string) $row["project_id"],
            "title" => $row["title"],
            "detail" => $row["detail"],
            "at" => $date->format("Y-m-d\TH:i:s.v\Z"),
            "unread" => (int) $row["is_read"] === 0,
            "actor" => $actor,
            "target" => $target
        ];
    }

    json_response([
        "debug" => "Updated notifications endpoint",
        "items" => $notifications
    ]);
} catch (Throwable $e) {

    error_log("Notifications error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}