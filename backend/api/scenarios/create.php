<?php
require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";
if ($_SERVER["REQUEST_METHOD"] !== "POST") api_error("method_not_allowed", "Method not allowed.", 405);
try {
    $member = require_project_member($pdo, $projectId);
    require_capability($member, "edit");
    $data = json_decode(file_get_contents("php://input"), true);
    $reqId = trim((string)($data["requirementId"] ?? ""));
    $title = trim((string)($data["title"] ?? ""));
    $description = trim((string)($data["description"] ?? ""));
    $type = $data["type"] ?? "positive";
    $precondition = trim((string)($data["precondition"] ?? ""));
    $priority = $data["priority"] ?? null;
    $testData = $data["testData"] ?? [];
    if ($priority === "") $priority = null;
    if ($priority !== null && !in_array($priority, ["critical", "high", "medium", "low"], true)) api_error("validation", "Invalid priority.", 422);
    if (!is_array($testData) || !array_is_list($testData)) api_error("validation", "Invalid test data.", 422);
    if (!preg_match('/^REQ-[0-9]{3,}$/', $reqId) || $title === "" || mb_strlen($title) > 255 || !in_array($type, ["positive", "negative"], true)) api_error("validation", "Invalid scenario data.", 422);
    $pdo->beginTransaction();
    $q=$pdo->prepare("SELECT id FROM specifications WHERE project_id=? AND public_id=? AND status='approved' FOR UPDATE"); $q->execute([$projectId,$reqId]); $parent=$q->fetch();
    if (!$parent) { $pdo->rollBack(); api_error("conflict", "Choose an approved requirement.", 409); }
    $q=$pdo->prepare("SELECT COALESCE(MAX(CAST(SUBSTRING(public_id,4) AS UNSIGNED)),0)+1 FROM scenarios WHERE project_id=?"); $q->execute([$projectId]); $id="SC-".str_pad((string)$q->fetchColumn(),3,"0",STR_PAD_LEFT);
    $q=$pdo->prepare("INSERT INTO scenarios (project_id,requirement_id,public_id,title,description,precondition,type,status,priority,origin,test_data) VALUES (?,?,?,?,?,?,?,'pending-review',?,'person',?)"); $q->execute([$projectId,$parent["id"],$id,$title,$description,$precondition ?: null,$type,$priority,json_encode($testData,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]); $internal=$pdo->lastInsertId();
    $q=$pdo->prepare("INSERT INTO item_history (project_id,item_type,item_id,actor_type,actor_id,action,note,resulting_status) VALUES (?,'scenario',?,'person',?,'created',NULL,'pending-review')"); $q->execute([$projectId,$internal,$_SESSION["user_id"]]);
    $pdo->commit(); $scenarioId=$id; $returnScenarioDetail=true; require __DIR__."/detail.php";
} catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); error_log("Scenario create error: ".$e->getMessage()); api_error("server_error","Could not create scenario.",500); }
