<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/analysis.php";
require_once __DIR__ . "/../n8n-integration.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "upload");

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    $text = $data["text"] ?? null;

    if (!is_string($text) || trim($text) === "") {

        api_error(
            "validation",
            "Requirements text is required.",
            422,
            ["text" => "Please enter at least one requirement."]
        );
    }

    $text = trim($text);

    // MySQL TEXT supports up to 65,535 bytes.
    if (strlen($text) > 65535) {

        api_error(
            "validation",
            "Requirements text is too long.",
            422,
            ["text" => "Maximum text size is 65,535 bytes."]
        );
    }

    begin_analysis($pdo, $projectId);

    // Store the submitted text for later AI processing.
    $stmt = $pdo->prepare(
        "INSERT INTO srs_documents (
            project_id,
            created_by,
            name,
            content
        )
        VALUES (?, ?, ?, ?)"
    );

    $stmt->execute([
        $projectId,
        $_SESSION["user_id"],
        "Typed requirements",
        $text
    ]);

    $documentId = (string) $pdo->lastInsertId();

    $files = [
        [
            "documentId" => $documentId,
            "name" => "Typed requirements",
            "source" => "typed"
        ]
    ];

    $jobId = create_analysis_job(
        $pdo,
        $projectId,
        $files,
        true
    );

    $pdo->commit();

    n8n_dispatch_typed_analysis(
        $pdo,
        $jobId,
        $projectId,
        $documentId,
        $text
    );

    json_response(["jobId" => $jobId], 202);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Typed requirements error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
