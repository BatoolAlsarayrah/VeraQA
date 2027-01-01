<?php

/**
 * Local Docker integration for the WF-01 typed requirements path.
 * Keep the n8n endpoint and callback token server-side.
 */
function n8n_ensure_callback_table($pdo)
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS n8n_job_callbacks (
        job_public_id VARCHAR(100) NOT NULL PRIMARY KEY,
        token_hash CHAR(64) NOT NULL,
        completed TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME NULL,
        CONSTRAINT fk_n8n_callback_job FOREIGN KEY (job_public_id)
            REFERENCES jobs(public_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function n8n_dispatch_analysis_documents($pdo, $jobId, $projectId, array $documents, $documentId = null)
{
    n8n_ensure_callback_table($pdo);

    $stmt = $pdo->prepare("SELECT language, ai_settings FROM projects WHERE id = ?");
    $stmt->execute([$projectId]);
    $project = $stmt->fetch();
    if (!$project) {
        throw new RuntimeException("Project was not found while preparing AI analysis.");
    }

    $stmt = $pdo->prepare("SELECT public_id AS id, description,
            COALESCE(NULLIF(original_text, ''), description) AS original_text
        FROM specifications
        WHERE project_id = ? AND status IN ('pending', 'pending-review', 'approved')
        ORDER BY added_at DESC, id DESC LIMIT 250");
    $stmt->execute([$projectId]);
    $existingRequirements = $stmt->fetchAll();

    $token = bin2hex(random_bytes(32));
    $stmt = $pdo->prepare("INSERT INTO n8n_job_callbacks (job_public_id, token_hash) VALUES (?, ?)");
    $stmt->execute([$jobId, hash('sha256', $token)]);

    $aiSettings = json_decode($project["ai_settings"] ?? "{}", true);
    if (!is_array($aiSettings)) $aiSettings = [];
    $ai = [
        "flagVague" => ($aiSettings["flagVague"] ?? true) !== false,
        "flagMissing" => ($aiSettings["flagMissing"] ?? true) !== false,
        "flagContradictions" => ($aiSettings["flagContradictions"] ?? true) !== false,
        "suggestRewrites" => ($aiSettings["suggestRewrites"] ?? true) !== false,
    ];

    $base = rtrim(getenv("VERAQA_PUBLIC_API_BASE_URL") ?: "http://backend", "/");
    $n8n = rtrim(getenv("N8N_BASE_URL") ?: "http://n8n:5678", "/");
    $payload = [
        "jobId" => $jobId,
        "projectId" => (string)$projectId,
        "language" => (($project["language"] ?? "en") === "ar") ? "ar" : "en",
        "callbackUrl" => $base . "/api/n8n/callback",
        "callbackToken" => $token,
        "ai" => $ai,
        "existingRequirements" => $existingRequirements,
        "documents" => $documents,
    ];
    if ($documentId !== null) $payload["documentId"] = (string)$documentId;

    $url = $n8n . "/webhook/qa-agent/v3/analysis";
    $context = stream_context_create([
        "http" => [
            "method" => "POST",
            "header" => "Content-Type: application/json\r\nAccept: application/json\r\n",
            "content" => json_encode($payload, JSON_THROW_ON_ERROR),
            "timeout" => 20,
            "ignore_errors" => true,
        ],
    ]);

    $body = @file_get_contents($url, false, $context);
    $status = 0;
    foreach ($http_response_header ?? [] as $header) {
        if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $m)) $status = (int)$m[1];
    }
    $response = is_string($body) ? json_decode($body, true) : null;

    if ($status < 200 || $status >= 300 || !is_array($response) || ($response["accepted"] ?? false) !== true) {
        $pdo->prepare("DELETE FROM n8n_job_callbacks WHERE job_public_id = ?")->execute([$jobId]);
        $error = ["code" => "workflow_unavailable", "message" => "The analysis workflow did not accept the job."];
        $pdo->prepare("UPDATE jobs SET status = 'failed', error = ?, finished_at = NOW() WHERE public_id = ?")
            ->execute([json_encode($error, JSON_THROW_ON_ERROR), $jobId]);
        error_log("n8n rejected analysis job " . $jobId . " with HTTP " . $status);
        throw new RuntimeException("The analysis workflow did not accept the job.");
    }
}

function n8n_dispatch_typed_analysis($pdo, $jobId, $projectId, $documentId, $text)
{
    n8n_dispatch_analysis_documents($pdo, $jobId, $projectId, [[
        "file" => "",
        "pages" => [["page" => 1, "text" => $text]],
    ]], $documentId);
}

function n8n_dispatch_uploaded_analysis($pdo, $jobId, $projectId, array $documents)
{
    n8n_dispatch_analysis_documents($pdo, $jobId, $projectId, $documents);
}

function n8n_dispatch_reanalysis($pdo, $jobId, $projectId, $requirementId)
{
    n8n_ensure_callback_table($pdo);

    $stmt = $pdo->prepare("SELECT language, ai_settings FROM projects WHERE id = ?");
    $stmt->execute([$projectId]);
    $project = $stmt->fetch();
    if (!$project) throw new RuntimeException("Project was not found while preparing requirement re-analysis.");

    $stmt = $pdo->prepare("SELECT public_id AS id, title, description AS text, status
        FROM specifications WHERE project_id = ? AND public_id = ?");
    $stmt->execute([$projectId, $requirementId]);
    $requirement = $stmt->fetch();
    if (!$requirement) throw new RuntimeException("Requirement was not found while preparing re-analysis.");
    if ($requirement["status"] === "approved") throw new RuntimeException("Return the requirement to review before re-analyzing it.");

    $stmt = $pdo->prepare("SELECT public_id AS id, description AS text
        FROM specifications WHERE project_id = ? AND public_id <> ?
        ORDER BY added_at DESC, id DESC LIMIT 80");
    $stmt->execute([$projectId, $requirementId]);
    $others = $stmt->fetchAll();

    $aiSettings = json_decode($project["ai_settings"] ?? "{}", true);
    if (!is_array($aiSettings)) $aiSettings = [];
    $ai = [
        "flagVague" => ($aiSettings["flagVague"] ?? true) !== false,
        "flagMissing" => ($aiSettings["flagMissing"] ?? true) !== false,
        "flagContradictions" => ($aiSettings["flagContradictions"] ?? true) !== false,
        "suggestRewrites" => ($aiSettings["suggestRewrites"] ?? true) !== false,
    ];

    $token = bin2hex(random_bytes(32));
    $stmt = $pdo->prepare("INSERT INTO n8n_job_callbacks (job_public_id, token_hash) VALUES (?, ?)");
    $stmt->execute([$jobId, hash("sha256", $token)]);

    $base = rtrim(getenv("VERAQA_PUBLIC_API_BASE_URL") ?: "http://backend", "/");
    $n8n = rtrim(getenv("N8N_BASE_URL") ?: "http://n8n:5678", "/");
    $payload = [
        "jobId" => $jobId,
        "projectId" => (string)$projectId,
        "language" => (($project["language"] ?? "en") === "ar") ? "ar" : "en",
        "callbackUrl" => $base . "/api/n8n/callback",
        "callbackToken" => $token,
        "ai" => $ai,
        "requirement" => [
            "id" => (string)$requirement["id"],
            "title" => (string)($requirement["title"] ?? ""),
            "text" => (string)$requirement["text"],
        ],
        "others" => $others,
    ];
    $context = stream_context_create(["http" => [
        "method" => "POST",
        "header" => "Content-Type: application/json\r\nAccept: application/json\r\n",
        "content" => json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
        "timeout" => 20,
        "ignore_errors" => true,
    ]]);
    $body = @file_get_contents($n8n . "/webhook/qa-agent/v3/reanalyze", false, $context);
    $status = 0;
    foreach ($http_response_header ?? [] as $header) {
        if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $m)) $status = (int)$m[1];
    }
    $response = is_string($body) ? json_decode($body, true) : null;
    if ($status < 200 || $status >= 300 || !is_array($response) || ($response["accepted"] ?? false) !== true) {
        $pdo->prepare("DELETE FROM n8n_job_callbacks WHERE job_public_id = ?")->execute([$jobId]);
        $error = ["code" => "workflow_unavailable", "message" => "The re-analysis workflow did not accept the job."];
        $pdo->prepare("UPDATE jobs SET status = 'failed', error = ?, finished_at = NOW() WHERE public_id = ?")
            ->execute([json_encode($error, JSON_THROW_ON_ERROR), $jobId]);
        error_log("n8n rejected re-analysis job " . $jobId . " with HTTP " . $status);
        throw new RuntimeException("The re-analysis workflow did not accept the job.");
    }
}

function n8n_callback_authorization()
{
    $header = $_SERVER["HTTP_AUTHORIZATION"] ?? "";
    if ($header === "" && function_exists("getallheaders")) {
        foreach (getallheaders() as $name => $value) {
            if (strtolower($name) === "authorization") { $header = $value; break; }
        }
    }
    return preg_match('/^Bearer\s+([a-f0-9]{64})$/i', $header, $m) ? $m[1] : null;
}

function n8n_save_analysis_result($pdo, $job, $callback)
{
    require_once __DIR__ . "/requirements/relationships.php";
    requirement_relationships_ensure_table($pdo);

    $result = $callback["result"] ?? null;
    if (!is_array($result) || !is_array($result["requirements"] ?? null) || !is_array($result["summary"] ?? null)) {
        throw new RuntimeException("WF-01 returned a result with an unsupported shape.");
    }

    $files = json_decode($job["files"] ?? "[]", true) ?: [];
    $documentId = null;
    $uploadedDocumentIds = [];
    foreach ($files as $file) {
        if (($file["source"] ?? "") === "typed" && isset($file["documentId"])) {
            $documentId = (int)$file["documentId"];
        } elseif (($file["source"] ?? "") === "upload" && isset($file["documentId"], $file["name"])) {
            $uploadedDocumentIds[(string)$file["name"]] = (int)$file["documentId"];
        }
    }
    $defaultUploadedDocumentId = count($uploadedDocumentIds) === 1 ? (int)reset($uploadedDocumentIds) : null;

    $pdo->beginTransaction();

    try {
        $projectId = (int)$job["project_id"];
        $lock = $pdo->prepare("SELECT id FROM projects WHERE id = ? FOR UPDATE");
        $lock->execute([$projectId]);
        if (!$lock->fetchColumn()) throw new RuntimeException("Project was deleted before analysis completed.");

        $stmt = $pdo->prepare("SELECT COALESCE(MAX(CAST(SUBSTRING(public_id, 5) AS UNSIGNED)), 0) FROM specifications WHERE project_id = ? AND public_id REGEXP '^REQ-[0-9]+$'");
        $stmt->execute([$projectId]);
        $next = (int)$stmt->fetchColumn() + 1;
        $ids = [];
        $requirements = $result["requirements"];
        $requirementTempIds = [];
        foreach ($requirements as $index => $requirement) {
            if (!is_array($requirement)) continue;
            $requirementTempIds[(string)($requirement["tempId"] ?? "N-" . str_pad((string)($index + 1), 3, "0", STR_PAD_LEFT))] = true;
        }
        $existingStmt = $pdo->prepare("SELECT id, public_id FROM specifications WHERE project_id = ? AND status IN ('pending', 'pending-review', 'approved')");
        $existingStmt->execute([$projectId]);
        $existingDbIds = [];
        foreach ($existingStmt->fetchAll() as $existingRow) $existingDbIds[$existingRow["public_id"]] = (int)$existingRow["id"];
        $duplicateNotices = [];
        foreach (($result["duplicates"] ?? []) as $group) {
            if (!is_array($group) || !is_array($group["requirementIds"] ?? null) || !in_array(($group["classification"] ?? ""), ["exact_duplicate", "semantic_duplicate"], true)) continue;
            $groupIds = array_values(array_unique(array_map("strval", $group["requirementIds"])));
            $newIds = array_values(array_filter($groupIds, fn($id) => isset($requirementTempIds[$id])));
            $existingIds = array_values(array_filter($groupIds, fn($id) => isset($existingDbIds[$id])));
            if (!$newIds) continue;
            // Keep every submitted version as a pending draft. Count only the additional
            // submissions beyond the first in a new-only group; against saved requirements,
            // each submitted match is a duplicate candidate.
            $noticeIds = $existingIds ? $newIds : array_slice($newIds, 1);
            foreach ($noticeIds as $duplicateId) $duplicateNotices[$duplicateId] = true;
        }

        $insert = $pdo->prepare("INSERT INTO specifications
            (srs_document_id, description, original_text, category, type, status, priority, title, public_id, origin, confidence, source_section, source_page, rewrite_text, project_id, added_by)
            VALUES (?, ?, ?, 'requirement', ?, 'pending', ?, ?, ?, 'ai', ?, ?, ?, ?, ?, ?)");

        foreach ($requirements as $index => $r) {
            if (!is_array($r) || !is_string($r["text"] ?? null) || trim($r["text"]) === "") continue;
            $tempId = (string)($r["tempId"] ?? "N-" . str_pad((string)($index + 1), 3, "0", STR_PAD_LEFT));
            $publicId = "REQ-" . str_pad((string)$next++, 3, "0", STR_PAD_LEFT);
            $rewrite = is_array($r["rewrite"] ?? null) ? ($r["rewrite"]["text"] ?? null) : null;
            $type = ($r["type"] ?? "functional") === "non-functional" ? "non-functional" : "functional";
            $sourceFile = is_array($r["source"] ?? null) ? (string)($r["source"]["file"] ?? "") : "";
            $requirementDocumentId = $uploadedDocumentIds[$sourceFile] ?? $defaultUploadedDocumentId ?? $documentId;
            $sourcePage = is_array($r["source"] ?? null) && is_numeric($r["source"]["page"] ?? null)
                ? max(1, (int)$r["source"]["page"])
                : 1;
            $insert->execute([
                $requirementDocumentId, $r["text"], $r["text"], $type,
                in_array(($r["priority"] ?? null), ["critical", "high", "medium", "low"], true) ? $r["priority"] : null,
                trim((string)($r["title"] ?? "")) ?: mb_substr($r["text"], 0, 55), $publicId,
                is_numeric($r["confidence"] ?? null) ? max(0, min(1, (float)$r["confidence"])) : null,
                trim((string)($r["section"] ?? "General")) ?: "General",
                $sourcePage,
                is_string($rewrite) && trim($rewrite) !== "" ? $rewrite : null,
                $projectId, (int)$job["started_by"],
            ]);
            $ids[$tempId] = ["db" => (int)$pdo->lastInsertId(), "public" => $publicId];
        }

        $relationInsert = $pdo->prepare("INSERT INTO requirement_relationships
            (project_id, requirement_id, related_requirement_id, relationship_type, description)
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE description = VALUES(description)");
        $resolveInternalId = function ($publicId) use (&$ids, &$existingDbIds) {
            return $ids[$publicId]["db"] ?? $existingDbIds[$publicId] ?? null;
        };
        $saveRelationPair = function ($a, $b, $type, $description) use ($relationInsert, $resolveInternalId, $projectId) {
            $aId = $resolveInternalId((string)$a);
            $bId = $resolveInternalId((string)$b);
            if (!$aId || !$bId || $aId === $bId) return;
            $relationInsert->execute([$projectId, $aId, $bId, $type, $description]);
            $relationInsert->execute([$projectId, $bId, $aId, $type, $description]);
        };

        foreach (($result["duplicates"] ?? []) as $group) {
            if (!is_array($group) || !is_array($group["requirementIds"] ?? null)) continue;
            $groupIds = array_values(array_unique(array_map("strval", $group["requirementIds"])));
            if (!array_intersect($groupIds, array_keys($ids))) continue;
            $classification = ($group["classification"] ?? "") === "exact_duplicate" ? "Exact duplicate" : "Possible duplicate";
            $description = trim($classification . (isset($group["reason"]) && trim((string)$group["reason"]) !== "" ? ": " . trim((string)$group["reason"]) : ""));
            for ($i = 0; $i < count($groupIds); $i++) {
                for ($j = $i + 1; $j < count($groupIds); $j++) {
                    $saveRelationPair($groupIds[$i], $groupIds[$j], "duplicate", $description);
                }
            }
        }

        foreach ($requirements as $index => $r) {
            if (!is_array($r)) continue;
            $tempId = (string)($r["tempId"] ?? "N-" . str_pad((string)($index + 1), 3, "0", STR_PAD_LEFT));
            foreach (($r["findings"] ?? []) as $finding) {
                if (!is_array($finding) || ($finding["kind"] ?? "") !== "contradiction") continue;
                $related = trim((string)($finding["related"] ?? ""));
                if ($related === "") continue;
                $saveRelationPair($tempId, $related, "contradiction", trim((string)($finding["text"] ?? "Possible contradiction")));
            }
        }

        $findingInsert = $pdo->prepare("INSERT INTO requirement_findings (requirement_id, finding_number, kind, description, phrase, related_requirement_id) VALUES (?, ?, ?, ?, ?, ?)");
        foreach ($requirements as $index => $r) {
            $tempId = (string)($r["tempId"] ?? "N-" . str_pad((string)($index + 1), 3, "0", STR_PAD_LEFT));
            if (!isset($ids[$tempId])) continue;
            foreach (($r["findings"] ?? []) as $n => $finding) {
                if (!is_array($finding)) continue;
                $kind = $finding["kind"] ?? "";
                if (!in_array($kind, ["ambiguous", "missing-information", "contradiction"], true)) continue;
                $relatedTemp = (string)($finding["related"] ?? "");
                $relatedId = $ids[$relatedTemp]["db"] ?? $existingDbIds[$relatedTemp] ?? null;
                $findingInsert->execute([
                    $ids[$tempId]["db"], $n + 1, $kind,
                    (string)($finding["text"] ?? ""),
                    is_string($finding["phrase"] ?? null) ? $finding["phrase"] : null,
                    $relatedId,
                ]);
            }
        }

        $savedRequirementCount = 0;
        $sections = [];
        $ambiguousCount = 0;
        $missingCount = 0;
        $rewriteCount = 0;
        $contradictionPairs = [];
        foreach ($requirements as $index => $r) {
            if (!is_array($r) || !is_string($r["text"] ?? null) || trim($r["text"]) === "") continue;
            $tempId = (string)($r["tempId"] ?? "N-" . str_pad((string)($index + 1), 3, "0", STR_PAD_LEFT));
            $savedRequirementCount++;
            $sections[trim((string)($r["section"] ?? "General")) ?: "General"] = true;
            if (is_array($r["rewrite"] ?? null) && is_string($r["rewrite"]["text"] ?? null) && trim($r["rewrite"]["text"]) !== "") $rewriteCount++;
            foreach (($r["findings"] ?? []) as $finding) {
                if (!is_array($finding)) continue;
                if (($finding["kind"] ?? "") === "ambiguous") $ambiguousCount++;
                if (($finding["kind"] ?? "") === "missing-information") $missingCount++;
                if (($finding["kind"] ?? "") === "contradiction") {
                    $related = (string)($finding["related"] ?? "");
                    if ($related !== "" && $related !== $tempId) {
                        $pair = [$tempId, $related];
                        sort($pair, SORT_STRING);
                        $contradictionPairs[implode("|", $pair)] = true;
                    }
                }
            }
        }
        $apiResult = [
            "requirements" => $savedRequirementCount,
            "duplicates" => count($duplicateNotices),
            "sections" => count($sections),
            "ambiguous" => $ambiguousCount,
            "missingInformation" => $missingCount,
            "contradictions" => count($contradictionPairs),
            "rewrites" => $rewriteCount,
        ];
        $steps = json_encode($callback["steps"] ?? json_decode($job["steps"] ?? "[]", true), JSON_THROW_ON_ERROR);
        $pdo->prepare("UPDATE jobs SET status = 'done', current_step = ?, steps = ?, progress = 1, result = ?, error = NULL, finished_at = NOW() WHERE public_id = ?")
            ->execute([(int)($callback["step"] ?? 3), $steps, json_encode($apiResult, JSON_THROW_ON_ERROR), $job["public_id"]]);
        $pdo->prepare("UPDATE n8n_job_callbacks SET completed = 1, completed_at = NOW() WHERE job_public_id = ?")
            ->execute([$job["public_id"]]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

function n8n_save_reanalysis_result($pdo, $job, array $callback)
{
    $result = $callback["result"] ?? null;
    $reanalyzed = is_array($result) ? ($result["requirement"] ?? null) : null;
    if (!is_array($reanalyzed) || !is_array($reanalyzed["findings"] ?? null)) {
        throw new RuntimeException("WF-02 returned a result with an unsupported shape.");
    }

    $files = json_decode($job["files"] ?? "[]", true);
    $requirementId = null;
    foreach (is_array($files) ? $files : [] as $file) {
        if (($file["source"] ?? null) === "reanalyze" && is_string($file["requirementId"] ?? null)) {
            $requirementId = $file["requirementId"];
            break;
        }
    }
    if (!$requirementId || ($reanalyzed["id"] ?? null) !== $requirementId) {
        throw new RuntimeException("WF-02 returned a different requirement than the one requested.");
    }

    $pdo->beginTransaction();
    try {
        $callbackStmt = $pdo->prepare("SELECT completed FROM n8n_job_callbacks WHERE job_public_id = ? FOR UPDATE");
        $callbackStmt->execute([$job["public_id"]]);
        $callbackState = $callbackStmt->fetch();
        if (!$callbackState) throw new RuntimeException("Callback registration was not found.");
        if ((int)$callbackState["completed"] === 1) { $pdo->commit(); return; }

        $jobStmt = $pdo->prepare("SELECT * FROM jobs WHERE public_id = ? FOR UPDATE");
        $jobStmt->execute([$job["public_id"]]);
        $lockedJob = $jobStmt->fetch();
        if (!$lockedJob || $lockedJob["kind"] !== "analysis") throw new RuntimeException("Callback is not for an analysis job.");

        $projectId = (int)$lockedJob["project_id"];
        $projectStmt = $pdo->prepare("SELECT id FROM projects WHERE id = ? FOR UPDATE");
        $projectStmt->execute([$projectId]);
        if (!$projectStmt->fetchColumn()) throw new RuntimeException("Project was deleted before re-analysis completed.");

        $requirementStmt = $pdo->prepare("SELECT id, public_id, status FROM specifications WHERE project_id = ? AND public_id = ? FOR UPDATE");
        $requirementStmt->execute([$projectId, $requirementId]);
        $requirement = $requirementStmt->fetch();
        if (!$requirement) throw new RuntimeException("Requirement was deleted before re-analysis completed.");

        if ($requirement["status"] === "approved") {
            $error = ["code" => "conflict", "message" => "The requirement was approved before re-analysis finished, so its results were not applied."];
            $pdo->prepare("UPDATE jobs SET status = 'failed', error = ?, finished_at = NOW() WHERE public_id = ?")
                ->execute([json_encode($error, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), $lockedJob["public_id"]]);
            $pdo->prepare("UPDATE n8n_job_callbacks SET completed = 1, completed_at = NOW() WHERE job_public_id = ?")
                ->execute([$lockedJob["public_id"]]);
            $pdo->commit();
            return;
        }

        $publicToInternal = [];
        $projectRequirements = $pdo->prepare("SELECT id, public_id FROM specifications WHERE project_id = ?");
        $projectRequirements->execute([$projectId]);
        foreach ($projectRequirements->fetchAll() as $row) $publicToInternal[(string)$row["public_id"]] = (int)$row["id"];

        $pdo->prepare("DELETE FROM requirement_findings WHERE requirement_id = ?")->execute([(int)$requirement["id"]]);
        $insertFinding = $pdo->prepare("INSERT INTO requirement_findings
            (requirement_id, finding_number, kind, description, phrase, related_requirement_id)
            VALUES (?, ?, ?, ?, ?, ?)");
        $counts = ["ambiguous" => 0, "missing-information" => 0, "contradiction" => 0];
        $contradictionPairs = [];
        $number = 0;
        foreach ($reanalyzed["findings"] as $finding) {
            if (!is_array($finding)) continue;
            $kind = $finding["kind"] ?? "";
            $description = trim((string)($finding["text"] ?? ""));
            if (!isset($counts[$kind]) || $description === "") continue;
            $relatedPublicId = trim((string)($finding["related"] ?? ""));
            $relatedId = null;
            if ($kind === "contradiction") {
                if ($relatedPublicId === "" || $relatedPublicId === $requirementId || !isset($publicToInternal[$relatedPublicId])) continue;
                $relatedId = $publicToInternal[$relatedPublicId];
                $pair = [$requirementId, $relatedPublicId];
                sort($pair, SORT_STRING);
                $contradictionPairs[implode("|", $pair)] = true;
            }
            $phrase = is_string($finding["phrase"] ?? null) && trim($finding["phrase"]) !== ""
                ? trim($finding["phrase"])
                : null;
            $insertFinding->execute([(int)$requirement["id"], ++$number, $kind, $description, $phrase, $relatedId]);
            $counts[$kind]++;
        }

        $priority = strtolower(trim((string)($reanalyzed["priority"] ?? "")));
        if (!in_array($priority, ["critical", "high", "medium", "low"], true)) $priority = "medium";
        $rewrite = is_array($reanalyzed["rewrite"] ?? null) && is_string($reanalyzed["rewrite"]["text"] ?? null)
            ? trim($reanalyzed["rewrite"]["text"])
            : "";
        $rewrite = $rewrite !== "" ? $rewrite : null;
        $pdo->prepare("UPDATE specifications SET priority = ?, rewrite_text = ? WHERE id = ?")
            ->execute([$priority, $rewrite, (int)$requirement["id"]]);

        $apiResult = [
            "requirements" => 1,
            "duplicates" => 0,
            "sections" => 1,
            "ambiguous" => $counts["ambiguous"],
            "missingInformation" => $counts["missing-information"],
            "contradictions" => count($contradictionPairs),
            "rewrites" => $rewrite === null ? 0 : 1,
        ];
        $steps = is_array($callback["steps"] ?? null) ? $callback["steps"] : (json_decode($lockedJob["steps"] ?? "[]", true) ?: []);
        $pdo->prepare("UPDATE jobs SET status = 'done', current_step = ?, steps = ?, progress = 1, result = ?, error = NULL, finished_at = NOW() WHERE public_id = ?")
            ->execute([max(0, (int)($callback["step"] ?? 1)), json_encode($steps, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), json_encode($apiResult, JSON_THROW_ON_ERROR), $lockedJob["public_id"]]);
        $pdo->prepare("UPDATE n8n_job_callbacks SET completed = 1, completed_at = NOW() WHERE job_public_id = ?")
            ->execute([$lockedJob["public_id"]]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

function n8n_dispatch_scenario_generation($pdo, $jobId, $projectId, array $requirements)
{
    n8n_ensure_callback_table($pdo);
    $stmt = $pdo->prepare("SELECT language FROM projects WHERE id = ?");
    $stmt->execute([$projectId]);
    $project = $stmt->fetch();
    if (!$project) throw new RuntimeException("Project was not found while preparing scenario generation.");

    $token = bin2hex(random_bytes(32));
    $stmt = $pdo->prepare("INSERT INTO n8n_job_callbacks (job_public_id, token_hash) VALUES (?, ?)");
    $stmt->execute([$jobId, hash("sha256", $token)]);
    $requirementPayload = [];
    foreach ($requirements as $requirement) {
        $text = trim((string)($requirement["requirement_text"] ?? ""));
        if ($text === "") continue;
        $requirementPayload[] = [
            "id" => (string)$requirement["public_id"],
            "title" => (string)$requirement["title"],
            "text" => $text,
            "type" => ($requirement["requirement_type"] ?? "") === "non-functional" ? "non-functional" : "functional",
        ];
    }
    if (!$requirementPayload) throw new RuntimeException("No approved requirement has usable text.");

    $base = rtrim(getenv("VERAQA_PUBLIC_API_BASE_URL") ?: "http://backend", "/");
    $n8n = rtrim(getenv("N8N_BASE_URL") ?: "http://n8n:5678", "/");
    $payload = [
        "jobId" => $jobId,
        "projectId" => (string)$projectId,
        "language" => (($project["language"] ?? "en") === "ar") ? "ar" : "en",
        "callbackUrl" => $base . "/api/n8n/callback",
        "callbackToken" => $token,
        "requirements" => $requirementPayload,
    ];
    $context = stream_context_create(["http" => [
        "method" => "POST",
        "header" => "Content-Type: application/json\r\nAccept: application/json\r\n",
        "content" => json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
        "timeout" => 20,
        "ignore_errors" => true,
    ]]);
    $body = @file_get_contents($n8n . "/webhook/qa-agent/v3/scenarios", false, $context);
    $status = 0;
    foreach ($http_response_header ?? [] as $header) {
        if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $m)) $status = (int)$m[1];
    }
    $response = is_string($body) ? json_decode($body, true) : null;
    if ($status < 200 || $status >= 300 || !is_array($response) || ($response["accepted"] ?? false) !== true) {
        $pdo->prepare("DELETE FROM n8n_job_callbacks WHERE job_public_id = ?")->execute([$jobId]);
        $error = ["code" => "workflow_unavailable", "message" => "The scenario-generation workflow did not accept the job."];
        $pdo->prepare("UPDATE jobs SET status = 'failed', error = ?, finished_at = NOW() WHERE public_id = ?")
            ->execute([json_encode($error, JSON_THROW_ON_ERROR), $jobId]);
        error_log("n8n rejected scenario generation job " . $jobId . " with HTTP " . $status);
        throw new RuntimeException("The scenario-generation workflow did not accept the job.");
    }
}

function n8n_update_scenario_generation_progress($pdo, $job, array $callback)
{
    $items = json_decode($job["files"] ?? "[]", true);
    if (!is_array($items)) $items = [];
    $allowed = [];
    foreach ($items as $index => $item) if (is_array($item) && isset($item["id"])) $allowed[(string)$item["id"]] = $index;
    foreach (($callback["items"] ?? []) as $incoming) {
        if (!is_array($incoming) || !isset($allowed[(string)($incoming["id"] ?? "")])) continue;
        $index = $allowed[(string)$incoming["id"]];
        $progress = $incoming["progress"] ?? "waiting";
        $items[$index]["progress"] = in_array($progress, ["waiting", "running", "done"], true) ? $progress : "waiting";
        $items[$index]["drafted"] = max(0, (int)($incoming["drafted"] ?? 0));
    }
    $steps = is_array($callback["steps"] ?? null) ? $callback["steps"] : (json_decode($job["steps"] ?? "[]", true) ?: []);
    $pdo->prepare("UPDATE jobs SET status = 'running', current_step = ?, steps = ?, progress = ?, files = ? WHERE public_id = ? AND status IN ('queued', 'running')")
        ->execute([max(0, (int)($callback["step"] ?? 0)), json_encode($steps, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), max(0, min(0.999, (float)($callback["progress"] ?? 0))), json_encode($items, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), $job["public_id"]]);
}

function n8n_save_scenario_generation_result($pdo, $job, array $callback)
{
    $result = $callback["result"] ?? null;
    if (!is_array($result) || !is_array($result["drafts"] ?? null)) throw new RuntimeException("WF-03 returned a result with an unsupported shape.");
    $pdo->beginTransaction();
    try {
        $cb = $pdo->prepare("SELECT completed FROM n8n_job_callbacks WHERE job_public_id = ? FOR UPDATE");
        $cb->execute([$job["public_id"]]); $state = $cb->fetch();
        if (!$state) throw new RuntimeException("Callback registration was not found.");
        if ((int)$state["completed"] === 1) { $pdo->commit(); return; }
        $jobStmt = $pdo->prepare("SELECT * FROM jobs WHERE public_id = ? FOR UPDATE");
        $jobStmt->execute([$job["public_id"]]); $lockedJob = $jobStmt->fetch();
        if (!$lockedJob || $lockedJob["kind"] !== "scenario-generation") throw new RuntimeException("Callback is not for scenario generation.");
        $projectId = (int)$lockedJob["project_id"];
        $items = json_decode($lockedJob["files"] ?? "[]", true); if (!is_array($items)) $items = [];
        $allowed = []; foreach ($items as $item) if (is_array($item) && isset($item["id"])) $allowed[(string)$item["id"]] = true;
        $reqStmt = $pdo->prepare("SELECT id, public_id, title FROM specifications WHERE project_id = ? AND status = 'approved' FOR UPDATE");
        $reqStmt->execute([$projectId]); $requirements = [];
        foreach ($reqStmt->fetchAll() as $r) if (isset($allowed[$r["public_id"]])) $requirements[$r["public_id"]] = $r;
        $nextStmt = $pdo->prepare("SELECT COALESCE(MAX(CAST(SUBSTRING(public_id, 4) AS UNSIGNED)), 0) FROM scenarios WHERE project_id = ? AND public_id REGEXP '^SC-[0-9]+$'");
        $nextStmt->execute([$projectId]); $nextId = (int)$nextStmt->fetchColumn() + 1;
        $insert = $pdo->prepare("INSERT INTO scenarios (project_id, requirement_id, public_id, title, description, precondition, type, status, priority, origin, test_data) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending-review', ?, 'ai', ?)");
        $history = $pdo->prepare("INSERT INTO item_history (project_id, item_type, item_id, actor_type, actor_id, action, note, resulting_status) VALUES (?, 'scenario', ?, 'ai', NULL, 'drafted', NULL, 'pending-review')");
        $groupsByReq = []; $drafted = 0; $seen = [];
        foreach ($result["drafts"] as $draft) {
            if (!is_array($draft)) continue;
            $reqId = trim((string)($draft["requirementId"] ?? ""));
            if (!isset($requirements[$reqId])) continue;
            $title = trim((string)($draft["title"] ?? "")); $description = trim((string)($draft["description"] ?? ""));
            if ($title === "" || $description === "") continue;
            $dedupe = $reqId . "|" . mb_strtolower($title, "UTF-8"); if (isset($seen[$dedupe])) continue; $seen[$dedupe] = true;
            $title = mb_substr($title, 0, 255, "UTF-8");
            $type = ($draft["type"] ?? "") === "negative" ? "negative" : "positive";
            $priority = in_array(($draft["priority"] ?? null), ["critical", "high", "medium", "low"], true) ? $draft["priority"] : null;
            $precondition = is_string($draft["precondition"] ?? null) ? trim($draft["precondition"]) : null; if ($precondition === "") $precondition = null;
            $testData = []; foreach (($draft["testData"] ?? []) as $entry) {
                if (!is_array($entry)) continue; $label = trim((string)($entry["label"] ?? ""));
                if ($label === "" || !array_key_exists("value", $entry)) continue;
                $testData[] = ["label" => mb_substr($label, 0, 100, "UTF-8"), "value" => mb_substr((string)$entry["value"], 0, 1000, "UTF-8")];
                if (count($testData) >= 8) break;
            }
            $publicId = "SC-" . str_pad((string)$nextId++, 3, "0", STR_PAD_LEFT);
            $insert->execute([$projectId, (int)$requirements[$reqId]["id"], $publicId, $title, $description, $precondition, $type, $priority, json_encode($testData, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)]);
            $history->execute([$projectId, (int)$pdo->lastInsertId()]);
            $groupsByReq[$reqId][] = ["id" => $publicId, "title" => $title, "type" => $type]; $drafted++;
        }
        $groups = [];
        foreach ($groupsByReq as $reqId => $scenarios) $groups[] = ["requirement" => ["id" => $reqId, "title" => $requirements[$reqId]["title"]], "scenarios" => $scenarios];
        $tooVague = [];
        foreach (($result["tooVague"] ?? []) as $entry) {
            if (!is_array($entry) || !is_array($entry["requirement"] ?? null)) continue;
            $reqId = (string)($entry["requirement"]["id"] ?? ""); $reason = trim((string)($entry["reason"] ?? ""));
            if (isset($requirements[$reqId]) && $reason !== "" && !isset($groupsByReq[$reqId])) $tooVague[] = ["requirement" => ["id" => $reqId, "title" => $requirements[$reqId]["title"]], "reason" => $reason];
        }
        $read = max(0, min(count($requirements), (int)($result["read"] ?? count($requirements))));
        $apiResult = ["drafted" => $drafted, "read" => $read, "covered" => count($groups), "duplicates" => 0, "tooVague" => $tooVague, "groups" => $groups];
        foreach ($items as &$item) { if (!is_array($item)) continue; $item["progress"] = "done"; $item["drafted"] = count($groupsByReq[(string)($item["id"] ?? "")] ?? []); } unset($item);
        $steps = is_array($callback["steps"] ?? null) ? $callback["steps"] : (json_decode($lockedJob["steps"] ?? "[]", true) ?: []);
        $pdo->prepare("UPDATE jobs SET status = 'done', current_step = ?, steps = ?, progress = 1, files = ?, result = ?, error = NULL, finished_at = NOW() WHERE public_id = ?")
            ->execute([max(0, (int)($callback["step"] ?? 3)), json_encode($steps, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), json_encode($items, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), json_encode($apiResult, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), $lockedJob["public_id"]]);
        $pdo->prepare("UPDATE n8n_job_callbacks SET completed = 1, completed_at = NOW() WHERE job_public_id = ?")->execute([$lockedJob["public_id"]]);
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
}

function n8n_dispatch_test_case_generation($pdo, $jobId, $projectId, array $scenarios)
{
    n8n_ensure_callback_table($pdo);

    $stmt = $pdo->prepare("SELECT language FROM projects WHERE id = ?");
    $stmt->execute([$projectId]);
    $project = $stmt->fetch();
    if (!$project) {
        throw new RuntimeException("Project was not found while preparing test-case generation.");
    }

    $token = bin2hex(random_bytes(32));
    $stmt = $pdo->prepare("INSERT INTO n8n_job_callbacks (job_public_id, token_hash) VALUES (?, ?)");
    $stmt->execute([$jobId, hash("sha256", $token)]);

    $scenarioPayload = [];
    foreach ($scenarios as $scenario) {
        $testData = json_decode($scenario["scenario_test_data"] ?? "[]", true);
        if (!is_array($testData)) $testData = [];
        $scenarioPayload[] = [
            "id" => (string)$scenario["scenario_public_id"],
            "title" => (string)$scenario["scenario_title"],
            "type" => $scenario["scenario_type"] === "negative" ? "negative" : "positive",
            "description" => (string)$scenario["scenario_description"],
            "precondition" => $scenario["scenario_precondition"],
            "testData" => $testData,
            "requirement" => [
                "id" => (string)$scenario["requirement_public_id"],
                "title" => (string)$scenario["requirement_title"],
                "text" => (string)$scenario["requirement_text"],
                "priority" => $scenario["requirement_priority"],
            ],
        ];
    }

    $base = rtrim(getenv("VERAQA_PUBLIC_API_BASE_URL") ?: "http://backend", "/");
    $n8n = rtrim(getenv("N8N_BASE_URL") ?: "http://n8n:5678", "/");
    $payload = [
        "jobId" => $jobId,
        "projectId" => (string)$projectId,
        "language" => (($project["language"] ?? "en") === "ar") ? "ar" : "en",
        "callbackUrl" => $base . "/api/n8n/callback",
        "callbackToken" => $token,
        "scenarios" => $scenarioPayload,
    ];

    $url = $n8n . "/webhook/qa-agent/v3/test-cases";
    $context = stream_context_create([
        "http" => [
            "method" => "POST",
            "header" => "Content-Type: application/json\r\nAccept: application/json\r\n",
            "content" => json_encode($payload, JSON_THROW_ON_ERROR),
            "timeout" => 20,
            "ignore_errors" => true,
        ],
    ]);

    $body = @file_get_contents($url, false, $context);
    $status = 0;
    foreach ($http_response_header ?? [] as $header) {
        if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $m)) $status = (int)$m[1];
    }
    $response = is_string($body) ? json_decode($body, true) : null;

    if ($status < 200 || $status >= 300 || !is_array($response) || ($response["accepted"] ?? false) !== true) {
        $pdo->prepare("DELETE FROM n8n_job_callbacks WHERE job_public_id = ?")->execute([$jobId]);
        $error = ["code" => "workflow_unavailable", "message" => "The test-case generation workflow did not accept the job."];
        $pdo->prepare("UPDATE jobs SET status = 'failed', error = ?, finished_at = NOW() WHERE public_id = ?")
            ->execute([json_encode($error, JSON_THROW_ON_ERROR), $jobId]);
        error_log("n8n rejected test-case generation job " . $jobId . " with HTTP " . $status);
        throw new RuntimeException("The test-case generation workflow did not accept the job.");
    }
}

function n8n_update_test_case_generation_progress($pdo, $job, array $callback)
{
    $items = json_decode($job["files"] ?? "[]", true);
    if (!is_array($items)) $items = [];

    $allowed = [];
    foreach ($items as $index => $item) {
        if (is_array($item) && isset($item["id"])) $allowed[(string)$item["id"]] = $index;
    }

    if (is_array($callback["items"] ?? null)) {
        foreach ($callback["items"] as $incoming) {
            if (!is_array($incoming) || !isset($incoming["id"])) continue;
            $id = (string)$incoming["id"];
            if (!isset($allowed[$id])) continue;
            $index = $allowed[$id];
            $progress = $incoming["progress"] ?? "waiting";
            $items[$index]["progress"] = in_array($progress, ["waiting", "running", "done"], true) ? $progress : "waiting";
            $items[$index]["drafted"] = max(0, (int)($incoming["drafted"] ?? 0));
        }
    }

    $steps = is_array($callback["steps"] ?? null)
        ? $callback["steps"]
        : (json_decode($job["steps"] ?? "[]", true) ?: []);
    $progress = max(0, min(0.999, (float)($callback["progress"] ?? 0)));
    $step = max(0, (int)($callback["step"] ?? 0));

    $pdo->prepare("UPDATE jobs SET status = 'running', current_step = ?, steps = ?, progress = ?, files = ? WHERE public_id = ? AND status IN ('queued', 'running')")
        ->execute([
            $step,
            json_encode($steps, JSON_THROW_ON_ERROR),
            $progress,
            json_encode($items, JSON_THROW_ON_ERROR),
            $job["public_id"],
        ]);
}

function n8n_save_test_case_generation_result($pdo, $job, array $callback)
{
    $result = $callback["result"] ?? null;
    if (!is_array($result) || !is_array($result["drafts"] ?? null)) {
        throw new RuntimeException("WF-04 returned a result with an unsupported shape.");
    }

    $pdo->beginTransaction();
    try {
        $callbackStmt = $pdo->prepare("SELECT completed FROM n8n_job_callbacks WHERE job_public_id = ? FOR UPDATE");
        $callbackStmt->execute([$job["public_id"]]);
        $callbackState = $callbackStmt->fetch();
        if (!$callbackState) throw new RuntimeException("Callback registration was not found.");
        if ((int)$callbackState["completed"] === 1) {
            $pdo->commit();
            return;
        }

        $jobStmt = $pdo->prepare("SELECT * FROM jobs WHERE public_id = ? FOR UPDATE");
        $jobStmt->execute([$job["public_id"]]);
        $lockedJob = $jobStmt->fetch();
        if (!$lockedJob || $lockedJob["kind"] !== "test-case-generation") {
            throw new RuntimeException("The callback does not belong to a test-case generation job.");
        }

        $projectId = (int)$lockedJob["project_id"];
        $projectStmt = $pdo->prepare("SELECT id FROM projects WHERE id = ? FOR UPDATE");
        $projectStmt->execute([$projectId]);
        if (!$projectStmt->fetchColumn()) throw new RuntimeException("Project was deleted before generation completed.");

        $jobItems = json_decode($lockedJob["files"] ?? "[]", true);
        if (!is_array($jobItems)) $jobItems = [];
        $allowedIds = [];
        foreach ($jobItems as $item) {
            if (is_array($item) && isset($item["id"])) $allowedIds[(string)$item["id"]] = true;
        }

        $scenarioStmt = $pdo->prepare("SELECT s.id, s.public_id, s.title, s.status
            FROM scenarios s WHERE s.project_id = ? AND s.status = 'approved' FOR UPDATE");
        $scenarioStmt->execute([$projectId]);
        $scenarioByPublicId = [];
        foreach ($scenarioStmt->fetchAll() as $scenario) {
            if (isset($allowedIds[$scenario["public_id"]])) $scenarioByPublicId[$scenario["public_id"]] = $scenario;
        }

        $existingStmt = $pdo->prepare("SELECT scenario_id FROM test_cases WHERE project_id = ?");
        $existingStmt->execute([$projectId]);
        $scenariosWithCases = [];
        foreach ($existingStmt->fetchAll() as $existing) $scenariosWithCases[(int)$existing["scenario_id"]] = true;

        $nextStmt = $pdo->prepare("SELECT COALESCE(MAX(CAST(SUBSTRING(public_id, 4) AS UNSIGNED)), 0)
            FROM test_cases WHERE project_id = ? AND public_id REGEXP '^TC-[0-9]+$'");
        $nextStmt->execute([$projectId]);
        $nextId = (int)$nextStmt->fetchColumn() + 1;

        $insert = $pdo->prepare("INSERT INTO test_cases
            (project_id, scenario_id, public_id, title, type, status, priority, origin, precondition, test_data, steps)
            VALUES (?, ?, ?, ?, ?, 'pending-review', NULL, 'ai', ?, ?, ?)");
        $history = $pdo->prepare("INSERT INTO item_history
            (project_id, item_type, item_id, actor_type, actor_id, action, note, resulting_status)
            VALUES (?, 'test-case', ?, 'ai', NULL, 'drafted', NULL, 'pending-review')");

        $savedByScenario = [];
        $drafted = 0;
        foreach ($result["drafts"] as $draft) {
            if (!is_array($draft)) continue;
            $scenarioPublicId = trim((string)($draft["scenarioId"] ?? ""));
            if (!isset($scenarioByPublicId[$scenarioPublicId])) continue;
            $scenario = $scenarioByPublicId[$scenarioPublicId];
            if (isset($scenariosWithCases[(int)$scenario["id"]])) continue;

            $title = trim((string)($draft["title"] ?? ""));
            if ($title === "") continue;
            if (function_exists("mb_substr")) $title = mb_substr($title, 0, 255, "UTF-8");
            else $title = substr($title, 0, 255);

            $type = $draft["type"] ?? "normal";
            if (!in_array($type, ["normal", "wrong-input", "limit"], true)) $type = "normal";
            $precondition = isset($draft["precondition"]) && is_string($draft["precondition"])
                ? trim($draft["precondition"])
                : null;
            if ($precondition === "") $precondition = null;

            $testData = [];
            if (is_array($draft["testData"] ?? null)) {
                foreach ($draft["testData"] as $entry) {
                    if (!is_array($entry)) continue;
                    $label = trim((string)($entry["label"] ?? ""));
                    if ($label === "" || !array_key_exists("value", $entry)) continue;
                    $testData[] = ["label" => $label, "value" => (string)$entry["value"]];
                    if (count($testData) >= 8) break;
                }
            }

            $steps = [];
            if (is_array($draft["steps"] ?? null)) {
                foreach ($draft["steps"] as $step) {
                    if (!is_array($step)) continue;
                    $action = trim((string)($step["action"] ?? ""));
                    $expected = trim((string)($step["expected"] ?? ""));
                    if ($action === "" || $expected === "") continue;
                    $steps[] = ["n" => count($steps) + 1, "action" => $action, "expected" => $expected];
                }
            }
            if (!$steps) continue;

            $publicId = "TC-" . str_pad((string)$nextId++, 3, "0", STR_PAD_LEFT);
            $insert->execute([
                $projectId,
                (int)$scenario["id"],
                $publicId,
                $title,
                $type,
                $precondition,
                json_encode($testData, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                json_encode($steps, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            ]);
            $testCaseDbId = (int)$pdo->lastInsertId();
            $history->execute([$projectId, $testCaseDbId]);
            $scenariosWithCases[(int)$scenario["id"]] = true;
            $savedByScenario[$scenarioPublicId][] = ["id" => $publicId, "title" => $title, "type" => $type];
            $drafted++;
        }

        $groups = [];
        foreach ($savedByScenario as $scenarioPublicId => $testCases) {
            $scenario = $scenarioByPublicId[$scenarioPublicId];
            $groups[] = [
                "scenario" => ["id" => $scenarioPublicId, "title" => $scenario["title"]],
                "testCases" => $testCases,
            ];
        }

        $needsTestData = [];
        foreach (($result["needsTestData"] ?? []) as $entry) {
            if (!is_array($entry) || !is_array($entry["scenario"] ?? null)) continue;
            $scenarioPublicId = (string)($entry["scenario"]["id"] ?? "");
            if (!isset($scenarioByPublicId[$scenarioPublicId]) || isset($savedByScenario[$scenarioPublicId])) continue;
            $reason = trim((string)($entry["reason"] ?? ""));
            if ($reason === "") continue;
            $needsTestData[] = [
                "scenario" => ["id" => $scenarioPublicId, "title" => $scenarioByPublicId[$scenarioPublicId]["title"]],
                "reason" => $reason,
            ];
        }

        $read = is_numeric($result["read"] ?? null)
            ? max(0, min(count($scenarioByPublicId), (int)$result["read"]))
            : count($scenarioByPublicId);
        $apiResult = [
            "drafted" => $drafted,
            "read" => $read,
            "covered" => count($groups),
            "needsTestData" => $needsTestData,
            "groups" => $groups,
        ];

        foreach ($jobItems as &$item) {
            if (!is_array($item)) continue;
            $item["progress"] = "done";
            $item["drafted"] = count($savedByScenario[(string)($item["id"] ?? "")] ?? []);
        }
        unset($item);

        $steps = is_array($callback["steps"] ?? null)
            ? $callback["steps"]
            : (json_decode($lockedJob["steps"] ?? "[]", true) ?: []);
        $pdo->prepare("UPDATE jobs SET status = 'done', current_step = ?, steps = ?, progress = 1, files = ?, result = ?, error = NULL, finished_at = NOW() WHERE public_id = ?")
            ->execute([
                max(0, (int)($callback["step"] ?? 3)),
                json_encode($steps, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                json_encode($jobItems, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                json_encode($apiResult, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                $lockedJob["public_id"],
            ]);
        $pdo->prepare("UPDATE n8n_job_callbacks SET completed = 1, completed_at = NOW() WHERE job_public_id = ?")
            ->execute([$lockedJob["public_id"]]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}
