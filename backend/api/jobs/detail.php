<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $jobId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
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

    $stmt = $pdo->prepare(
        "SELECT *
         FROM jobs
         WHERE public_id = ?"
    );

    $stmt->execute([$jobId]);

    $job = $stmt->fetch();

    if (!$job) {
        api_error("not_found", "Job not found.", 404);
    }

    $member = require_project_member(
        $pdo,
        $job["project_id"]
    );

    if (!in_array(
        "workspace",
        $member["capabilities"],
        true
    )) {
        api_error("not_found", "Job not found.", 404);
    }

    json_response(format_job($job));

} catch (Throwable $e) {

    error_log("Job detail error: " . $e->getMessage());

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}