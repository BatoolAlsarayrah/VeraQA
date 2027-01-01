<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

try {
    require_project_member($pdo, $projectId);
    $userId = $_SESSION["user_id"];

    if ($_SERVER["REQUEST_METHOD"] === "POST") {
        $input = json_decode(file_get_contents("php://input"), true);
        $status = is_array($input) ? ($input["status"] ?? null) : null;
        if (!in_array($status, ["available", "busy", "away", "do-not-disturb"], true)) {
            api_error("invalid_presence", "Choose a valid availability status.", 422, ["status" => "Choose a valid status."]);
        }
        $stmt = $pdo->prepare(
            "INSERT INTO user_presence (user_id, status, last_seen_at)
             VALUES (?, ?, UTC_TIMESTAMP())
             ON DUPLICATE KEY UPDATE status = VALUES(status), last_seen_at = UTC_TIMESTAMP()"
        );
        $stmt->execute([$userId, $status]);
    } elseif ($_SERVER["REQUEST_METHOD"] !== "GET") {
        api_error("method_not_allowed", "This request method is not allowed.", 405);
    }

    $stmt = $pdo->prepare(
        "INSERT INTO user_presence (user_id, status, last_seen_at)
         VALUES (?, 'available', UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE last_seen_at = UTC_TIMESTAMP()"
    );
    $stmt->execute([$userId]);

    $stmt = $pdo->prepare(
        "SELECT u.id, CONCAT(u.first_name, ' ', u.last_name) AS name,
                COALESCE(up.status, 'available') AS status, up.last_seen_at
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
         LEFT JOIN user_presence up ON up.user_id = u.id
         WHERE pm.project_id = ?
         ORDER BY u.first_name, u.last_name"
    );
    $stmt->execute([$projectId]);
    $items = [];
    $cutoff = new DateTimeImmutable("-5 minutes", new DateTimeZone("UTC"));
    foreach ($stmt->fetchAll() as $row) {
        $status = "offline";
        if (!empty($row["last_seen_at"])) {
            $lastSeen = new DateTimeImmutable($row["last_seen_at"], new DateTimeZone("UTC"));
            if ($lastSeen >= $cutoff) $status = $row["status"];
        }
        $items[] = ["id" => (string) $row["id"], "name" => $row["name"], "status" => $status];
    }
    json_response(["items" => $items]);
} catch (Throwable $e) {
    error_log("Project presence error: " . $e->getMessage());
    api_error("server_error", "Unable to load availability right now.", 500);
}
