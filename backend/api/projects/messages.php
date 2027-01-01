<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

function message_context($type, $id)
{
    $tables = [
        "requirement" => ["specifications", "public_id"],
        "scenario" => ["scenarios", "public_id"],
        "test-case" => ["test_cases", "public_id"],
        "defect" => ["defects", "public_id"]
    ];

    if ($type === "project" && $id === null) {
        return null;
    }
    if (!is_string($type) || !isset($tables[$type]) || !is_string($id) || $id === "") {
        api_error("invalid_context", "Choose a valid project item.", 422);
    }
    return $tables[$type];
}

try {
    $member = require_project_member($pdo, $projectId);
    $heartbeat = $pdo->prepare(
        "INSERT INTO user_presence (user_id, status, last_seen_at)
         VALUES (?, 'available', UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE last_seen_at = UTC_TIMESTAMP()"
    );
    $heartbeat->execute([$_SESSION["user_id"]]);
    $context = $_GET["context"] ?? "project";
    $contextId = $_GET["itemId"] ?? null;
    $table = message_context($context, $contextId);

    if ($table !== null) {
        if (in_array($context, ["requirement", "scenario", "test-case"], true)) {
            require_capability($member, "workspace");
        }
        $visible = "SELECT id FROM {$table[0]} WHERE project_id = ? AND {$table[1]} = ?";
        $params = [$projectId, $contextId];
        if ($context === "defect" && !in_array("workspace", $member["capabilities"], true)) {
            $visible .= " AND (assignee_id = ? OR reporter_id = ?)";
            $params[] = $_SESSION["user_id"];
            $params[] = $_SESSION["user_id"];
        }
        $check = $pdo->prepare($visible);
        $check->execute($params);
        if (!$check->fetchColumn()) {
            api_error("not_found", "Project item not found.", 404);
        }
    }

    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $stmt = $pdo->prepare(
            "SELECT m.id, m.body, m.created_at, u.id AS user_id,
                    CONCAT(u.first_name, ' ', u.last_name) AS user_name,
                    COALESCE(up.status, 'available') AS presence_status,
                    up.last_seen_at
             FROM project_messages m
             JOIN users u ON u.id = m.sender_id
             LEFT JOIN user_presence up ON up.user_id = u.id
             WHERE m.project_id = ? AND m.context_type = ?
               AND (m.context_id <=> ?)
             ORDER BY m.id ASC"
        );
        $stmt->execute([$projectId, $context, $contextId]);
        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $at = new DateTimeImmutable($row["created_at"], new DateTimeZone("UTC"));
            $items[] = [
                "id" => (string) $row["id"],
                "body" => $row["body"],
                "at" => $at->format("Y-m-d\\TH:i:s\\Z"),
                "actor" => [
                    "type" => "person",
                    "id" => (string) $row["user_id"],
                    "name" => $row["user_name"],
                    "presence" => message_presence($row)
                ]
            ];
        }
        json_response(["items" => $items]);
    }

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        api_error("method_not_allowed", "This request method is not allowed.", 405);
    }

    $input = json_decode(file_get_contents("php://input"), true);
    $body = is_array($input) ? trim((string) ($input["body"] ?? "")) : "";
    $length = function_exists("mb_strlen") ? mb_strlen($body) : strlen($body);
    if ($body === "" || $length > 2000) {
        api_error("invalid_message", "Write a message up to 2,000 characters.", 422, ["body" => "Enter a message up to 2,000 characters."]);
    }

    $pdo->beginTransaction();
    $stmt = $pdo->prepare(
        "INSERT INTO project_messages (project_id, sender_id, context_type, context_id, body)
         VALUES (?, ?, ?, ?, ?)"
    );
    $stmt->execute([$projectId, $_SESSION["user_id"], $context, $contextId, $body]);
    $messageId = (string) $pdo->lastInsertId();

    $targetType = $context === "project" ? "messages" : $context;
    $targetId = $contextId;
    $title = $context === "project" ? "New project message" : "New comment on " . $contextId;
    $detail = function_exists("mb_substr") ? mb_substr($body, 0, 180) : substr($body, 0, 180);
    $notify = $pdo->prepare(
        "INSERT INTO notifications
            (user_id, project_id, title, detail, actor_type, actor_id, target_type, target_id)
         SELECT pm.user_id, ?, ?, ?, 'person', ?, ?, ?
         FROM project_members pm
         WHERE pm.project_id = ? AND pm.user_id <> ?"
    );
    $notify->execute([$projectId, $title, $detail, $_SESSION["user_id"], $targetType, $targetId, $projectId, $_SESSION["user_id"]]);
    $pdo->commit();

    $stmt = $pdo->prepare(
        "SELECT m.created_at, u.id AS user_id,
                CONCAT(u.first_name, ' ', u.last_name) AS user_name,
                COALESCE(up.status, 'available') AS presence_status,
                up.last_seen_at
         FROM project_messages m JOIN users u ON u.id = m.sender_id
         LEFT JOIN user_presence up ON up.user_id = u.id
         WHERE m.id = ?"
    );
    $stmt->execute([$messageId]);
    $row = $stmt->fetch();
    $at = new DateTimeImmutable($row["created_at"], new DateTimeZone("UTC"));
    json_response([
        "id" => $messageId,
        "body" => $body,
        "at" => $at->format("Y-m-d\\TH:i:s\\Z"),
        "actor" => [
            "type" => "person",
            "id" => (string) $row["user_id"],
            "name" => $row["user_name"],
            "presence" => message_presence($row)
        ]
    ], 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log("Project message error: " . $e->getMessage());
    api_error("server_error", "Unable to load or send this message.", 500);
}

function message_presence($row)
{
    if (empty($row["last_seen_at"])) return "offline";
    $lastSeen = new DateTimeImmutable($row["last_seen_at"], new DateTimeZone("UTC"));
    $cutoff = new DateTimeImmutable("-5 minutes", new DateTimeZone("UTC"));
    if ($lastSeen < $cutoff) return "offline";
    return in_array($row["presence_status"], ["available", "busy", "away", "do-not-disturb"], true)
        ? $row["presence_status"]
        : "available";
}
