<?php

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/n8n-integration.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

$token = n8n_callback_authorization();
if ($token === null) {
    api_error("unauthorized", "A valid callback token is required.", 401);
}

$body = json_decode(file_get_contents("php://input"), true);
if (!is_array($body) || !is_string($body["jobId"] ?? null)) {
    api_error("validation", "A jobId and callback event are required.", 422);
}

$jobId = $body["jobId"];
$event = $body["event"] ?? "";
if (!in_array($event, ["progress", "done", "failed"], true)) {
    api_error("validation", "Unsupported callback event.", 422);
}

try {
    n8n_ensure_callback_table($pdo);
    $stmt = $pdo->prepare("SELECT j.*, c.token_hash, c.completed
        FROM jobs j INNER JOIN n8n_job_callbacks c ON c.job_public_id = j.public_id
        WHERE j.public_id = ?");
    $stmt->execute([$jobId]);
    $job = $stmt->fetch();
    if (!$job || !hash_equals($job["token_hash"], hash('sha256', $token))) {
        api_error("unauthorized", "The callback token is invalid.", 401);
    }

    // Repeated terminal callbacks are harmless and do not duplicate saved requirements.
    if ((int)$job["completed"] === 1) {
        json_response(["accepted" => true, "duplicate" => true]);
    }

    if ($event === "progress") {
        $progress = max(0, min(0.999, (float)($body["progress"] ?? 0)));
        $step = max(0, (int)($body["step"] ?? 0));
        $steps = isset($body["steps"]) && is_array($body["steps"])
            ? json_encode($body["steps"], JSON_THROW_ON_ERROR)
            : $job["steps"];
        if ($job["kind"] === "test-case-generation") {
            n8n_update_test_case_generation_progress($pdo, $job, $body);
        } elseif ($job["kind"] === "scenario-generation") {
            n8n_update_scenario_generation_progress($pdo, $job, $body);
        } else {
            $pdo->prepare("UPDATE jobs SET status = 'running', current_step = ?, steps = ?, progress = ? WHERE public_id = ? AND status IN ('queued', 'running')")
                ->execute([$step, $steps, $progress, $jobId]);
        }
        json_response(["accepted" => true]);
    }

    if ($event === "failed") {
        $defaultMessage = match ($job["kind"]) {
            "scenario-generation" => "The scenario generation workflow failed.",
            "test-case-generation" => "The test-case generation workflow failed.",
            default => "The analysis workflow failed.",
        };
        $err = is_array($body["error"] ?? null) ? $body["error"] : ["code" => "ai_failed", "message" => $defaultMessage];
        $errorJson = json_encode([
            "code" => (string)($err["code"] ?? "ai_failed"),
            "message" => (string)($err["message"] ?? $defaultMessage),
        ], JSON_THROW_ON_ERROR);
        $pdo->beginTransaction();
        $pdo->prepare("UPDATE jobs SET status = 'failed', error = ?, finished_at = NOW() WHERE public_id = ? AND status IN ('queued', 'running')")
            ->execute([$errorJson, $jobId]);
        $pdo->prepare("UPDATE n8n_job_callbacks SET completed = 1, completed_at = NOW() WHERE job_public_id = ?")
            ->execute([$jobId]);
        $pdo->commit();
        json_response(["accepted" => true]);
    }

    if ($job["kind"] === "analysis") {
        $jobFiles = json_decode($job["files"] ?? "[]", true);
        $isReanalysis = is_array($jobFiles) && count(array_filter($jobFiles, fn($file) => is_array($file) && ($file["source"] ?? null) === "reanalyze")) > 0;
        if ($isReanalysis) {
            n8n_save_reanalysis_result($pdo, $job, $body);
        } else {
            n8n_save_analysis_result($pdo, $job, $body);
        }
    } elseif ($job["kind"] === "test-case-generation") {
        n8n_save_test_case_generation_result($pdo, $job, $body);
    } elseif ($job["kind"] === "scenario-generation") {
        n8n_save_scenario_generation_result($pdo, $job, $body);
    } else {
        api_error("validation", "This callback job type is not supported yet.", 422);
    }
    json_response(["accepted" => true]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log("n8n callback failed for job " . $jobId . ": " . $e->getMessage());
    api_error("server_error", "The workflow result could not be saved.", 500);
}
