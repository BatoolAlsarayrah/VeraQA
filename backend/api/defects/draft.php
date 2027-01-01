<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../runs/helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);
    $rulesStmt = $pdo->prepare("SELECT rules FROM projects WHERE id = ?");
$rulesStmt->execute([$projectId]);
$rules = json_decode($rulesStmt->fetchColumn() ?: "{}", true) ?? [];

if (
    $member["role"] === "qa-engineer" &&
    ($rules["engineersReportDefects"] ?? true) === false
) {
    api_error("forbidden", "QA engineers cannot report defects in this project.", 403);
}
    require_capability($member, "draft-defect");

    $body = json_decode(file_get_contents("php://input"), true);
    $source = is_array($body) ? ($body["source"] ?? null) : null;
    $runNumber = is_array($source) ? ($source["run"] ?? null) : null;
    $testCaseId = is_array($source) ? ($source["testCaseId"] ?? null) : null;
    $stepNumber = is_array($source) ? ($source["step"] ?? null) : null;
    $stepResult = is_array($source) ? ($source["result"] ?? null) : null;
    $sourceReason = is_array($source) && is_string($source["reason"] ?? null)
        ? $source["reason"]
        : null;
    $actualNote = is_array($body) && is_string($body["actualNote"] ?? null)
        ? trim($body["actualNote"])
        : "";

    if (
        !is_int($runNumber) || $runNumber < 1 ||
        !is_string($testCaseId) || !preg_match('/^[a-zA-Z0-9_-]+$/', $testCaseId) ||
        !is_int($stepNumber) || $stepNumber < 1 ||
        !in_array($stepResult, ["failed", "blocked"], true) ||
        ($stepResult === "blocked" && !in_array($sourceReason, ["environment-down", "test-data-missing", "blocked-by-defect", "depends-on-test", "other"], true)) ||
        mb_strlen($actualNote) > 2000
    ) {
        api_error("validation", "Provide a valid failed or blocked test source and actual result.", 422);
    }

    $test = run_test_detail($pdo, $projectId, $runNumber, $testCaseId);
    if ($test === null) {
        api_error("not_found", "The failed test was not found in this project run.", 404);
    }

    $failedStep = null;
    $failedExpected = "";
    foreach ($test["testCase"]["steps"] as $step) {
        if ((int)($step["n"] ?? 0) === $stepNumber) {
            $failedStep = (int)$step["n"];
            $failedExpected = is_string($step["expected"] ?? null)
                ? trim($step["expected"])
                : "";
            break;
        }
    }
    if ($failedStep === null) {
        api_error("validation", "The selected step is not part of this test case.", 422);
    }

    $projectStmt = $pdo->prepare("SELECT language FROM projects WHERE id = ?");
    $projectStmt->execute([$projectId]);
    $project = $projectStmt->fetch();
    if (!$project) {
        api_error("not_found", "Project not found.", 404);
    }

    $requirementTextStmt = $pdo->prepare(
        "SELECT description FROM specifications WHERE project_id = ? AND public_id = ? LIMIT 1"
    );
    $requirementTextStmt->execute([$projectId, $test["requirement"]["id"]]);
    $requirementText = $requirementTextStmt->fetchColumn();

    $existingStmt = $pdo->prepare(
        "SELECT public_id AS id, title, status FROM defects WHERE project_id = ? ORDER BY id DESC LIMIT 40"
    );
    $existingStmt->execute([$projectId]);
    $existingDefects = $existingStmt->fetchAll();

    $payload = [
        "language" => (($project["language"] ?? "en") === "ar") ? "ar" : "en",
        "requirement" => [
            "id" => $test["requirement"]["id"],
            "title" => $test["requirement"]["title"],
            "text" => is_string($requirementText) ? $requirementText : $test["requirement"]["title"],
        ],
        "scenario" => $test["scenario"],
        "testCase" => $test["testCase"],
        "failedStep" => $failedStep,
        "sourceResult" => $stepResult,
        "sourceReason" => $sourceReason,
        "actualNote" => mb_substr($actualNote, 0, 2000),
        "environment" => $test["environment"] ?? $test["run"]["environment"],
        "existingDefects" => $existingDefects,
    ];

    if (function_exists("set_time_limit")) {
        @set_time_limit(55);
    }
    $n8n = rtrim(getenv("N8N_BASE_URL") ?: "http://n8n:5678", "/");
    $url = $n8n . "/webhook/qa-agent/v3/defect-draft";
    $context = stream_context_create([
        "http" => [
            "method" => "POST",
            "header" => "Content-Type: application/json\r\nAccept: application/json\r\n",
            "content" => json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            "timeout" => 50,
            "ignore_errors" => true,
        ],
    ]);

    $responseBody = @file_get_contents($url, false, $context);
    $status = 0;
    foreach ($http_response_header ?? [] as $header) {
        if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $matches)) {
            $status = (int)$matches[1];
        }
    }
    $response = is_string($responseBody) ? json_decode($responseBody, true) : null;
    $draft = is_array($response) ? ($response["draft"] ?? null) : null;
    $description = is_array($draft) && is_string($draft["description"] ?? null)
        ? trim($draft["description"])
        : "";

    if ($description === "") {
        $testTitle = $test["testCase"]["title"] ?? $testCaseId;
        $isArabic = ($project["language"] ?? "en") === "ar";
        if ($isArabic) {
            $description = $stepResult === "blocked"
                ? "تعذّر إكمال الاختبار «" . $testTitle . "» عند الخطوة " . $failedStep
                : "لم يحقق الاختبار «" . $testTitle . "» النتيجة المتوقعة عند الخطوة " . $failedStep;
            $description .= ". المتوقع: " . $failedExpected;
            if ($actualNote !== "") {
                $description .= ". ملاحظة المختبر: " . $actualNote;
            }
        } else {
            $description = $stepResult === "blocked"
                ? "Test case \"" . $testTitle . "\" could not complete step " . $failedStep
                : "Test case \"" . $testTitle . "\" did not meet the expected result at step " . $failedStep;
            $description .= ". Expected: " . $failedExpected;
            if ($actualNote !== "") {
                $description .= ". Tester observation: " . $actualNote;
            }
        }
    }

    if (
        $status < 200 || $status >= 300 ||
        !is_array($response) || ($response["ok"] ?? false) !== true ||
        !is_array($draft) || !is_string($draft["title"] ?? null) ||
        !in_array($draft["severity"] ?? null, ["critical", "high", "medium", "low"], true) ||
        !is_string($draft["expected"] ?? null) ||
        !(is_string($draft["actual"] ?? null) || ($draft["actual"] ?? null) === null)
    ) {
        error_log("WF-07 defect draft failed for project " . $projectId . " with HTTP " . $status);
        api_error(
            "workflow_unavailable",
            "The AI draft could not be created. You can still complete the defect report manually.",
            502
        );
    }

    json_response([
        "draft" => [
            "title" => $draft["title"],
            "description" => $description,
            "severity" => $draft["severity"],
            "expected" => $draft["expected"],
            "actual" => $draft["actual"],
        ],
    ]);
} catch (Throwable $e) {
    error_log("WF-07 defect draft endpoint failed: " . $e->getMessage());
    api_error(
        "server_error",
        "The AI draft could not be created. You can still complete the defect report manually.",
        500
    );
}
