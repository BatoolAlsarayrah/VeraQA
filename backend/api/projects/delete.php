<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "DELETE") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $pdo->beginTransaction();

    // Lock the project before deleting its records.
    $stmt = $pdo->prepare(
        "SELECT id, name
         FROM projects
         WHERE id = ?
         FOR UPDATE"
    );

    $stmt->execute([$projectId]);
    $project = $stmt->fetch();

    if (!$project) {
        $pdo->rollBack();

        api_error(
            "not_found",
            "Project not found.",
            404
        );
    }

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "owner");

    $data = json_decode(file_get_contents("php://input"), true);

    $confirmName = $data["confirmName"] ?? null;

    // The confirmation must match the project name exactly.
    if (
        !is_string($confirmName) ||
        $confirmName !== $project["name"]
    ) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Type the project name exactly as it’s shown.",
            422,
            [
                "confirmName" =>
                    "Type the project name exactly as it’s shown."
            ]
        );
    }

    // Delete approval records.
    $stmt = $pdo->prepare(
        "DELETE a
         FROM approved_specifications a
         JOIN specifications s
             ON s.id = a.specification_id
         WHERE s.project_id = ?"
    );

    $stmt->execute([$projectId]);

    // Delete rejection records.
    $stmt = $pdo->prepare(
        "DELETE d
         FROM declined_specifications d
         JOIN specifications s
             ON s.id = d.specification_id
         WHERE s.project_id = ?"
    );

    $stmt->execute([$projectId]);

    // Delete SRS document-user relationships.
    $stmt = $pdo->prepare(
        "DELETE du
         FROM srs_document_users du
         JOIN srs_documents sd
             ON sd.id = du.srs_document_id
         WHERE sd.project_id = ?"
    );

    $stmt->execute([$projectId]);

    // Delete specifications before their SRS documents.
    $stmt = $pdo->prepare(
        "DELETE FROM specifications
         WHERE project_id = ?"
    );

    $stmt->execute([$projectId]);

    // Delete project memberships.
    $stmt = $pdo->prepare(
        "DELETE FROM project_members
         WHERE project_id = ?"
    );

    $stmt->execute([$projectId]);

    // Delete the project.
    // Remaining dependent records are removed by CASCADE.
    $stmt = $pdo->prepare(
        "DELETE FROM projects
         WHERE id = ?"
    );

    $stmt->execute([$projectId]);

    $pdo->commit();

    http_response_code(204);
    exit;

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to delete the project.",
        500
    );
}