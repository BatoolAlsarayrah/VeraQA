<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";
require_once __DIR__ . "/relationships.php";

/** @var string $projectId */
/** @var string $requirementId */

if (
    $_SERVER["REQUEST_METHOD"] !== "GET" &&
    !($returnRequirementDetail ?? false)
) {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "workspace");

    // Retrieve the requirement.
    $sql = requirement_summary_sql();

    $sql .= " WHERE s.project_id = ?
              AND s.public_id = ?";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([$projectId, $requirementId]);

    $row = $stmt->fetch();

    if (!$row) {
        api_error("not_found", "Requirement not found.", 404);
    }

    $internalId = $row["id"];

    $requirement = requirement_summary($row);
    requirement_relationships_ensure_table($pdo);

    $stmt = $pdo->prepare("SELECT r.relationship_type, r.description,
            related.public_id AS related_id, related.title AS related_title, related.description AS related_text
        FROM requirement_relationships r
        INNER JOIN specifications related ON related.id = r.related_requirement_id AND related.project_id = r.project_id
        WHERE r.project_id = ? AND r.requirement_id = ?
        ORDER BY r.relationship_type, related.public_id");
    $stmt->execute([$projectId, $internalId]);
    $relations = [];
    foreach ($stmt->fetchAll() as $relation) {
        $relations[] = [
            "type" => $relation["relationship_type"],
            "description" => $relation["description"],
            "related" => $relation["related_id"],
            "relatedTitle" => $relation["related_title"],
            "relatedText" => $relation["related_text"],
        ];
    }

    // Retrieve the original SRS document.
    $sourceFile = null;

    if ($row["srs_document_id"] !== null) {

        $stmt = $pdo->prepare(
            "SELECT name FROM srs_documents
             WHERE id = ?
             AND project_id = ?"
        );

        $stmt->execute([
            $row["srs_document_id"],
            $projectId
        ]);

        $sourceFile = $stmt->fetchColumn();

        if ($sourceFile === false) {
            $sourceFile = null;
        }
    }

    // Retrieve AI findings.
    $stmt = $pdo->prepare(
        "SELECT
            f.finding_number,
            f.kind,
            f.description,
            f.is_resolved,
            f.phrase,
            s.public_id AS related_id
         FROM requirement_findings f
         LEFT JOIN specifications s
            ON s.id = f.related_requirement_id
            AND s.project_id = ?
         WHERE f.requirement_id = ?
         ORDER BY f.finding_number ASC"
    );

    $stmt->execute([$projectId, $internalId]);

    $findings = [];

    foreach ($stmt->fetchAll() as $finding) {

        $findings[] = [
            "n" => (int) $finding["finding_number"],
            "kind" => $finding["kind"],
            "text" => $finding["description"],
            "phrase" => (
                $finding["phrase"] !== null &&
                $finding["phrase"] !== "" &&
                str_contains($row["description"], $finding["phrase"])
            ) ? $finding["phrase"] : null,
            "related" => $finding["related_id"],
            "resolved" => (bool) $finding["is_resolved"]
        ];
    }

    // Retrieve the person who made the review decision.
    $decidedBy = null;

    if ($row["decided_by"] !== null) {

        $stmt = $pdo->prepare(
            "SELECT id, first_name, last_name
             FROM users
             WHERE id = ?"
        );

        $stmt->execute([$row["decided_by"]]);

        $person = $stmt->fetch();

        if ($person) {

            $decidedBy = [
                "id" => (string) $person["id"],
                "name" => $person["first_name"] . " " .
                          $person["last_name"]
            ];
        }
    }

    // Retrieve linked test scenarios.
    $stmt = $pdo->prepare(
        "SELECT public_id, title, status
         FROM scenarios
         WHERE requirement_id = ?
         AND project_id = ?
         ORDER BY public_id ASC"
    );

    $stmt->execute([$internalId, $projectId]);

    $scenarios = [];

    foreach ($stmt->fetchAll() as $scenario) {

        $scenarios[] = [
            "id" => $scenario["public_id"],
            "title" => $scenario["title"],
            "status" => $scenario["status"]
        ];
    }

    // Retrieve requirement history.
    $stmt = $pdo->prepare(
        "SELECT
            h.actor_type,
            h.actor_id,
            h.action,
            h.note,
            h.created_at,
            u.first_name,
            u.last_name
         FROM item_history h
         LEFT JOIN users u
            ON u.id = h.actor_id
            AND h.actor_type = 'person'
         WHERE h.project_id = ?
         AND h.item_type = 'requirement'
         AND h.item_id = ?
         ORDER BY h.created_at ASC, h.id ASC"
    );

    $stmt->execute([$projectId, $internalId]);

    $history = [];

    foreach ($stmt->fetchAll() as $event) {

        if ($event["actor_type"] === "ai") {

            $actor = [
                "type" => "ai"
            ];

        } else {

            $actor = [
                "type" => "person",
                "id" => (string) $event["actor_id"],
                "name" => trim(
                    $event["first_name"] . " " .
                    $event["last_name"]
                )
            ];
        }

        $history[] = [
            "at" => requirement_utc_date($event["created_at"]),
            "actor" => $actor,
            "action" => $event["action"],
            "note" => $event["note"]
        ];
    }

    // Add the detailed fields to the requirement summary.
    $requirement["type"] = $row["type"];
    $requirement["origin"] = $row["origin"];

    $requirement["confidence"] =
        $row["confidence"] !== null
            ? (float) $row["confidence"]
            : null;
    
    $requirement["original"] = (
    $row["original_text"] !== null &&
    $row["original_text"] !== $row["description"]
) ? $row["original_text"] : null;
    $requirement["addedBy"] = null;

if ($row["added_by"] !== null) {
    $stmt = $pdo->prepare("
        SELECT id, first_name, last_name
        FROM users
        WHERE id = ?
    ");

    $stmt->execute([$row["added_by"]]);
    $addedBy = $stmt->fetch();

    if ($addedBy) {
        $requirement["addedBy"] = [
            "id" => (string) $addedBy["id"],
            "name" => trim(
                $addedBy["first_name"] . " " .
                $addedBy["last_name"]
            )
        ];
    }
}

$requirement["addedAt"] = requirement_utc_date(
    $row["added_at"]
);

    $requirement["source"] = [
        "file" => $sourceFile,
        "section" => $row["source_section"],
        "page" => $row["source_page"] !== null
            ? (int) $row["source_page"]
            : null
    ];

    $requirement["findings"] = $findings;
    $requirement["relations"] = $relations;

    $requirement["rewrite"] =
        $row["rewrite_text"] !== null
            ? ["text" => $row["rewrite_text"]]
            : null;

    $requirement["rejectionReason"] = $row["rejection_reason"];
    $requirement["decidedBy"] = $decidedBy;

    $requirement["decidedAt"] =
        requirement_utc_date($row["decided_at"]);

    $requirement["scenarios"] = $scenarios;
    $requirement["history"] = $history;

    json_response($requirement);

} catch (Throwable $e) {

    error_log("Requirement detail error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
