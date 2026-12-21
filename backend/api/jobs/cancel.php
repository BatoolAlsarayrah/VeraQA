<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $jobId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error(
        "method_not_allowed",
        "This request method is not allowed.",
        405
    );
}

if (!isset($_SESSION["user_id"])) {
    api_error(
        "unauthorized",
        "You must be signed in.",
        401
    );
}

try {

    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        "SELECT *
         FROM jobs
         WHERE public_id = ?
         FOR UPDATE"
    );

    $stmt->execute([$jobId]);

    $job = $stmt->fetch();

    if (!$job) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Job not found.",
            404
        );
    }

    $member = require_project_member(
        $pdo,
        $job["project_id"]
    );

    $isStarter =
        (int) $job["started_by"] ===
        (int) $_SESSION["user_id"];

    $requiredCapability =
        $job["kind"] === "analysis"
            ? "upload"
            : "approve";

    $canCancel = $isStarter || in_array(
        $requiredCapability,
        $member["capabilities"],
        true
    );

    if (!$canCancel) {

        $pdo->rollBack();

        api_error(
            "forbidden",
            "You do not have permission to cancel this job.",
            403
        );
    }

    if (!in_array(
        $job["status"],
        ["queued", "running"],
        true
    )) {

        $pdo->rollBack();

        api_error(
            "conflict",
            "This job has already finished.",
            409
        );
    }

    $stmt = $pdo->prepare(
        "UPDATE jobs
         SET status = 'cancelled',
             finished_at = NOW(),
             result = NULL,
             error = NULL
         WHERE id = ?"
    );

    $stmt->execute([$job["id"]]);

    $stmt = $pdo->prepare(
        "SELECT *
         FROM jobs
         WHERE id = ?"
    );

    $stmt->execute([$job["id"]]);

    $updatedJob = $stmt->fetch();

    $response = format_job($updatedJob);

    $pdo->commit();

    json_response($response);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Job cancellation error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}