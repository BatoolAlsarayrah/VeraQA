<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    $userId = $_SESSION["user_id"];
    $projectId = $_GET["projectId"] ?? null;

    $sql = "UPDATE notifications
            SET is_read = 1
            WHERE user_id = ?
            AND is_read = 0";

    $params = [$userId];

    // Optionally limit the update to one project.
    if ($projectId !== null) {

        if (!is_string($projectId) ||
            !preg_match('/^[1-9][0-9]*$/', $projectId)) {

            api_error("not_found", "Project not found.", 404);
        }

        require_project_member($pdo, $projectId);

        $sql .= " AND project_id = ?";
        $params[] = $projectId;
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    http_response_code(204);
    exit;

} catch (Throwable $e) {

    error_log("Read all notifications error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}