<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";

// Only allow GET requests.
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

// Check whether the user is signed in.
if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    // Retrieve projects the user is a member of.
    $stmt = $pdo->prepare(
        "SELECT
            p.id,
            p.name,
            p.description,
            p.type,
            p.stage,
            r.name AS role_name
         FROM project_members pm
         INNER JOIN projects p ON p.id = pm.project_id
         INNER JOIN roles r ON r.id = pm.role_id
         WHERE pm.user_id = :user_id"
    );

    $stmt->execute(["user_id" => $_SESSION["user_id"]]);

    $rows = $stmt->fetchAll();

    $projects = [];

    foreach ($rows as $row) {

        $role = str_replace(" ", "-", strtolower($row["role_name"]));

        $projects[] = [
            "id" => (string) $row["id"],
            "name" => $row["name"],
            "description" => $row["description"] ?? "",
            "role" => $role,
            "stage" => $row["stage"],
            "solo" => $row["type"] === "solo"
        ];
    }

    json_response([
        "items" => $projects
    ]);

} catch (Throwable $e) {

    error_log("Projects error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}