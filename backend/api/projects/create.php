<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        api_error("validation", "Invalid request body.", 422);
    }

    $name = $data["name"] ?? "";
    $description = $data["description"] ?? "";
    $team = $data["team"] ?? "";

    $fields = [];

    if (!is_string($name) || trim($name) === "") {
        $fields["name"] = "Give the project a name.";
    } elseif (mb_strlen(trim($name)) > 255) {
        $fields["name"] = "Use 255 characters or fewer.";
    }

    if (!is_string($description) || mb_strlen($description) > 500) {
        $fields["description"] = "Use 500 characters or fewer.";
    }

    if (!in_array($team, ["solo", "team"], true)) {
        $fields["team"] = "Choose a valid project type.";
    }

    if (!empty($fields)) {
        api_error("validation", "Check the highlighted fields, then try again.", 422, $fields);
    }

    $name = trim($name);
    $description = trim($description);
    $userId = $_SESSION["user_id"];

    // Start a database transaction.
    $pdo->beginTransaction();

    // Find the Project Manager role.
    $stmt = $pdo->prepare(
        "SELECT id FROM roles WHERE name = :name"
    );

    $stmt->execute(["name" => "Project Manager"]);
    $roleId = $stmt->fetchColumn();

    if (!$roleId) {
        throw new RuntimeException("Project Manager role not found.");
    }

    // Create the project.
    $stmt = $pdo->prepare(
        "INSERT INTO projects
            (name, description, type, created_by, stage)
         VALUES
            (:name, :description, :type, :created_by, :stage)"
    );

    $stmt->execute([
        "name" => $name,
        "description" => $description,
        "type" => $team,
        "created_by" => $userId,
        "stage" => "getting-started"
    ]);

    $projectId = $pdo->lastInsertId();

    // Add the creator as Project Manager.
    $stmt = $pdo->prepare(
        "INSERT INTO project_members
            (project_id, user_id, role_id)
         VALUES
            (:project_id, :user_id, :role_id)"
    );

    $stmt->execute([
        "project_id" => $projectId,
        "user_id" => $userId,
        "role_id" => $roleId
    ]);

    $pdo->commit();

    // Return the newly created project.
    json_response([
        "id" => (string) $projectId,
        "name" => $name,
        "description" => $description,
        "role" => "project-manager",
        "stage" => "getting-started",
        "solo" => $team === "solo"
    ], 201);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Create project error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}