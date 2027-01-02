<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/analysis.php";
require_once __DIR__ . "/../n8n-integration.php";

/** @var string $projectId */
/** @var string $requirementId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error(
        "method_not_allowed",
        "This request method is not allowed.",
        405
    );
}

try {

    $member = require_project_member($pdo, $projectId);

    if (!in_array("ai", $member["capabilities"], true)) {
        require_capability($member, "reanalyze");
    }

    begin_analysis($pdo, $projectId);

    $stmt = $pdo->prepare(
        "SELECT id, public_id, status, assignee_id
         FROM specifications
         WHERE project_id = ?
         AND public_id = ?
         FOR UPDATE"
    );

    $stmt->execute([
        $projectId,
        $requirementId
    ]);

    $requirement = $stmt->fetch();

    if (!$requirement) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Requirement not found.",
            404
        );
    }

    $canReanalyzeAssigned =
        in_array("reanalyze", $member["capabilities"], true) &&
        !in_array("ai", $member["capabilities"], true);

    if ($canReanalyzeAssigned) {
        require_assigned_to_current_user($pdo, $requirement["assignee_id"], "requirements", $member);
    }

    if ($requirement["status"] === "approved") {

        $pdo->rollBack();

        api_error(
            "conflict",
            "Return it to review first.",
            409
        );
    }

    $files = [
        [
            "source" => "reanalyze",
            "requirementId" => $requirement["public_id"]
        ]
    ];

    $jobId = create_analysis_job(
        $pdo,
        $projectId,
        $files,
        false,
        true
    );

    $pdo->commit();

    n8n_dispatch_reanalysis(
        $pdo,
        $jobId,
        $projectId,
        $requirement["public_id"]
    );

    json_response([
        "jobId" => $jobId
    ], 202);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Requirement reanalysis error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}
