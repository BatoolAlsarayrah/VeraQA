<?php
require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";
if ($_SERVER["REQUEST_METHOD"] !== "POST") api_error("method_not_allowed", "Method not allowed.", 405);
try {
    $member = require_project_member($pdo, $projectId); require_capability($member, "edit");
    $data=json_decode(file_get_contents("php://input"),true); $scenarioId=trim((string)($data["scenarioId"]??"")); $title=trim((string)($data["title"]??"")); $steps=$data["steps"]??[]; $type=$data["type"]??"normal"; $precondition=trim((string)($data["precondition"]??"")); $priority=$data["priority"]??null; $testData=$data["testData"]??[];
    if($priority==="")$priority=null; if($priority!==null&&!in_array($priority,["critical","high","medium","low"],true))api_error("validation","Invalid priority.",422); if(!is_array($testData)||!array_is_list($testData))api_error("validation","Invalid test data.",422);
    if (!preg_match('/^SC-[0-9]{3,}$/',$scenarioId) || $title==="" || mb_strlen($title)>255 || !in_array($type,["normal","wrong-input","limit"],true) || !is_array($steps) || count($steps)<1) api_error("validation","Invalid test case data.",422);
    $clean=[]; foreach($steps as $i=>$s){ if(!is_array($s)||trim((string)($s["action"]??""))===""||trim((string)($s["expected"]??""))==="") api_error("validation","Each step needs an action and expected result.",422); $clean[]=["n"=>$i+1,"action"=>trim($s["action"]),"expected"=>trim($s["expected"])]; }
    $pdo->beginTransaction(); $q=$pdo->prepare("SELECT id FROM scenarios WHERE project_id=? AND public_id=? AND status='approved' FOR UPDATE"); $q->execute([$projectId,$scenarioId]); $parent=$q->fetch(); if(!$parent){$pdo->rollBack();api_error("conflict","Choose an approved scenario.",409);}
    $q=$pdo->prepare("SELECT COALESCE(MAX(CAST(SUBSTRING(public_id,4) AS UNSIGNED)),0)+1 FROM test_cases WHERE project_id=?"); $q->execute([$projectId]); $id="TC-".str_pad((string)$q->fetchColumn(),3,"0",STR_PAD_LEFT);
    $q=$pdo->prepare("INSERT INTO test_cases (project_id,scenario_id,public_id,title,type,status,priority,origin,precondition,test_data,steps) VALUES (?,?,?,?,?,'pending-review',?,'person',?,?,?)"); $q->execute([$projectId,$parent["id"],$id,$title,$type,$priority,$precondition?:null,json_encode($testData,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE),json_encode($clean,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]); $internal=$pdo->lastInsertId();
    $q=$pdo->prepare("INSERT INTO item_history (project_id,item_type,item_id,actor_type,actor_id,action,note,resulting_status) VALUES (?,'test-case',?,'person',?,'created',NULL,'pending-review')"); $q->execute([$projectId,$internal,$_SESSION["user_id"]]); $pdo->commit(); $testCaseId=$id; $returnTestCaseDetail=true; require __DIR__."/detail.php";
} catch(Throwable $e){ if($pdo->inTransaction())$pdo->rollBack(); error_log("Test case create error: ".$e->getMessage()); api_error("server_error","Could not create test case.",500); }
