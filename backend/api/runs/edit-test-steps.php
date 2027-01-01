<?php
require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") api_error("method_not_allowed", "Method not allowed.", 405);
try {
    $member = require_project_member($pdo, $projectId);
    require_capability($member, "edit");
    $body = json_decode(file_get_contents("php://input"), true);
    $steps = $body["steps"] ?? null;
    if (!is_array($steps) || !array_is_list($steps) || count($steps) < 1 || count($steps) > 50) {
        api_error("validation", "Add between 1 and 50 steps.", 422, ["steps" => "Add between 1 and 50 steps."]);
    }
    $clean = [];
    foreach ($steps as $i => $step) {
        if (!is_array($step) || !is_string($step["action"] ?? null) || !is_string($step["expected"] ?? null) || trim($step["action"]) === "" || trim($step["expected"]) === "") {
            api_error("validation", "Each step needs an action and expected result.", 422, ["steps" => "Fill in the action and expected result for every step."]);
        }
        $clean[] = ["n" => $i + 1, "action" => trim($step["action"]), "expected" => trim($step["expected"])];
    }

    $q = $pdo->prepare("SELECT id, status FROM test_runs WHERE project_id = ? AND run_number = ? LIMIT 1");
    $q->execute([$projectId, $runNumber]);
    $run = $q->fetch();
    if (!$run || $run["status"] !== "active") api_error("conflict", "Steps can only be edited in an active run.", 409);

    $q = $pdo->prepare("SELECT tc.id, tc.title, tc.status, e.result FROM test_cases tc JOIN test_run_entries e ON e.test_case_id = tc.id JOIN test_runs tr ON tr.id = e.run_id AND tr.project_id = tc.project_id WHERE tc.project_id = ? AND tc.public_id = ? AND tr.id = ? LIMIT 1");
    $q->execute([$projectId, $testCaseId, $run["id"]]);
    $case = $q->fetch();
    if (!$case || $case["status"] !== "approved") api_error("not_found", "Approved test case not found in this run.", 404);
    if ($case["result"] !== "not-run") api_error("conflict", "Steps are locked after a result has been recorded.", 409);

    $q = $pdo->prepare("UPDATE test_cases SET steps = ?, updated_at = NOW() WHERE id = ? AND project_id = ?");
    $q->execute([json_encode($clean, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), $case["id"], $projectId]);
    $q = $pdo->prepare("INSERT INTO item_history (project_id, item_type, item_id, actor_type, actor_id, action, note) VALUES (?, 'test-case', ?, 'person', ?, 'edited', 'Steps edited before recording a run result.')");
    $q->execute([$projectId, $case["id"], $_SESSION["user_id"]]);
    $q = $pdo->prepare("INSERT INTO activity_logs (project_id, actor_type, actor_id, type, action, item_type, item_id, item_title) VALUES (?, 'person', ?, 'test-case', 'edited', 'test-case', ?, ?)");
    $q->execute([$projectId, $_SESSION["user_id"], $testCaseId, $case["title"]]);
    json_response(["steps" => $clean]);
} catch (Throwable $e) {
    error_log("Run test steps edit error: " . $e->getMessage());
    api_error("server_error", "Could not save test case steps.", 500);
}
