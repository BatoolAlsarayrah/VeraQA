<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string|null $otherUserId */

function direct_presence($row)
{
    if (empty($row["last_seen_at"])) return "offline";
    $lastSeen = new DateTimeImmutable($row["last_seen_at"], new DateTimeZone("UTC"));
    if ($lastSeen < new DateTimeImmutable("-5 minutes", new DateTimeZone("UTC"))) return "offline";
    return in_array($row["presence_status"], ["available", "busy", "away", "do-not-disturb"], true)
        ? $row["presence_status"]
        : "available";
}

function direct_message_at($value)
{
    return (new DateTimeImmutable($value, new DateTimeZone("UTC")))
        ->format("Y-m-d\\TH:i:s\\Z");
}

try {
    require_project_member($pdo, $projectId);
    $myId = (string) $_SESSION["user_id"];

    $heartbeat = $pdo->prepare(
        "INSERT INTO user_presence (user_id, status, last_seen_at)
         VALUES (?, 'available', UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE last_seen_at = UTC_TIMESTAMP()"
    );
    $heartbeat->execute([$myId]);

    if ($otherUserId === null) {
        if ($_SERVER["REQUEST_METHOD"] !== "GET") {
            api_error("method_not_allowed", "This request method is not allowed.", 405);
        }
        $stmt = $pdo->prepare(
            "SELECT u.id, CONCAT(u.first_name, ' ', u.last_name) AS name,
                    COALESCE(up.status, 'available') AS presence_status, up.last_seen_at,
                    (SELECT dm.body
                     FROM direct_messages dm
                     WHERE dm.project_id = pm.project_id
                       AND ((dm.sender_id = ? AND dm.recipient_id = u.id)
                            OR (dm.sender_id = u.id AND dm.recipient_id = ?))
                     ORDER BY dm.id DESC LIMIT 1) AS last_message,
                    (SELECT dm.created_at
                     FROM direct_messages dm
                     WHERE dm.project_id = pm.project_id
                       AND ((dm.sender_id = ? AND dm.recipient_id = u.id)
                            OR (dm.sender_id = u.id AND dm.recipient_id = ?))
                     ORDER BY dm.id DESC LIMIT 1) AS last_at,
                    (SELECT COUNT(*)
                     FROM direct_messages dm
                     WHERE dm.project_id = pm.project_id
                       AND dm.sender_id = u.id AND dm.recipient_id = ?
                       AND dm.read_at IS NULL) AS unread_count
             FROM project_members pm
             JOIN users u ON u.id = pm.user_id
             LEFT JOIN user_presence up ON up.user_id = u.id
             WHERE pm.project_id = ? AND pm.user_id <> ?
             ORDER BY last_at DESC, u.first_name, u.last_name"
        );
        $stmt->execute([$myId, $myId, $myId, $myId, $myId, $projectId, $myId]);
        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $items[] = [
                "id" => (string) $row["id"],
                "name" => $row["name"],
                "presence" => direct_presence($row),
                "lastMessage" => $row["last_message"],
                "at" => $row["last_at"] ? direct_message_at($row["last_at"]) : null,
                "unreadCount" => (int) $row["unread_count"]
            ];
        }
        json_response(["items" => $items]);
    }

    if ($otherUserId === $myId) {
        api_error("invalid_recipient", "Choose another project member.", 422);
    }
    $memberCheck = $pdo->prepare(
        "SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?"
    );
    $memberCheck->execute([$projectId, $otherUserId]);
    if (!$memberCheck->fetchColumn()) {
        api_error("not_found", "Project member not found.", 404);
    }

    if ($_SERVER["REQUEST_METHOD"] === "POST") {
        $input = json_decode(file_get_contents("php://input"), true);
        $body = is_array($input) ? trim((string) ($input["body"] ?? "")) : "";
        $length = function_exists("mb_strlen") ? mb_strlen($body) : strlen($body);
        if ($body === "" || $length > 2000) {
            api_error("invalid_message", "Write a message up to 2,000 characters.", 422, ["body" => "Enter a message up to 2,000 characters."]);
        }
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            "INSERT INTO direct_messages (project_id, sender_id, recipient_id, body)
             VALUES (?, ?, ?, ?)"
        );
        $stmt->execute([$projectId, $myId, $otherUserId, $body]);
        $messageId = (string) $pdo->lastInsertId();
        $detail = function_exists("mb_substr") ? mb_substr($body, 0, 180) : substr($body, 0, 180);
        $notify = $pdo->prepare(
            "INSERT INTO notifications
                (user_id, project_id, title, detail, actor_type, actor_id, target_type, target_id)
             VALUES (?, ?, 'New direct message', ?, 'person', ?, 'direct-messages', ?)"
        );
        $notify->execute([$otherUserId, $projectId, $detail, $myId, $myId]);
        $pdo->commit();
        $stmt = $pdo->prepare(
            "SELECT dm.id, dm.body, dm.created_at, u.id AS user_id,
                    CONCAT(u.first_name, ' ', u.last_name) AS user_name,
                    COALESCE(up.status, 'available') AS presence_status, up.last_seen_at
             FROM direct_messages dm
             JOIN users u ON u.id = dm.sender_id
             LEFT JOIN user_presence up ON up.user_id = u.id
             WHERE dm.id = ?"
        );
        $stmt->execute([$messageId]);
        $row = $stmt->fetch();
        json_response([
            "id" => $messageId,
            "body" => $body,
            "at" => direct_message_at($row["created_at"]),
            "actor" => [
                "type" => "person",
                "id" => (string) $row["user_id"],
                "name" => $row["user_name"],
                "presence" => direct_presence($row)
            ]
        ], 201);
    }

    if ($_SERVER["REQUEST_METHOD"] !== "GET") {
        api_error("method_not_allowed", "This request method is not allowed.", 405);
    }
    $markRead = $pdo->prepare(
        "UPDATE direct_messages SET read_at = UTC_TIMESTAMP()
         WHERE project_id = ? AND sender_id = ? AND recipient_id = ? AND read_at IS NULL"
    );
    $markRead->execute([$projectId, $otherUserId, $myId]);
    $markMessageNotificationsRead = $pdo->prepare(
        "UPDATE notifications
         SET is_read = 1
         WHERE user_id = ? AND project_id = ?
           AND target_type = 'direct-messages' AND target_id = ?
           AND is_read = 0"
    );
    $markMessageNotificationsRead->execute([$myId, $projectId, $otherUserId]);
    $stmt = $pdo->prepare(
        "SELECT dm.id, dm.body, dm.created_at, u.id AS user_id,
                CONCAT(u.first_name, ' ', u.last_name) AS user_name,
                COALESCE(up.status, 'available') AS presence_status, up.last_seen_at
         FROM direct_messages dm
         JOIN users u ON u.id = dm.sender_id
         LEFT JOIN user_presence up ON up.user_id = u.id
         WHERE dm.project_id = ?
           AND ((dm.sender_id = ? AND dm.recipient_id = ?)
                OR (dm.sender_id = ? AND dm.recipient_id = ?))
         ORDER BY dm.id ASC"
    );
    $stmt->execute([$projectId, $myId, $otherUserId, $otherUserId, $myId]);
    $items = [];
    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            "id" => (string) $row["id"],
            "body" => $row["body"],
            "at" => direct_message_at($row["created_at"]),
            "actor" => [
                "type" => "person",
                "id" => (string) $row["user_id"],
                "name" => $row["user_name"],
                "presence" => direct_presence($row)
            ]
        ];
    }
    json_response(["items" => $items]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log("Direct messages error: " . $e->getMessage());
    api_error("server_error", "Unable to load or send this direct message.", 500);
}
