<?php

require_once __DIR__ . "/../defects/helpers.php";

function workspace_rows($pdo, $sql, $params = [])
{
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return $stmt->fetchAll();
}

function workspace_count($pdo, $sql, $params = [])
{
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return (int) $stmt->fetchColumn();
}

function workspace_item($type, $id, $title)
{
    if ($id === null) {
        return null;
    }

    return [
        "type" => $type,
        "id" => (string) $id,
        "title" => $title ?? ""
    ];
}

function workspace_run($number, $name)
{
    return [
        "number" => (int) $number,
        "name" => $name
    ];
}

function workspace_defect($id, $title, $status)
{
    if ($id === null) {
        return null;
    }

    return [
        "id" => (string) $id,
        "title" => $title,
        "status" => $status
    ];
}

function workspace_review_counts($pdo, $projectId, $table, $assigneeId = null)
{
    // Only allow known database tables.
    if (!in_array(
        $table,
        ["specifications", "scenarios", "test_cases"],
        true
    )) {
        throw new InvalidArgumentException("Invalid table.");
    }

    $sql = "SELECT
            COUNT(*) AS total,
            SUM(status = 'approved') AS approved,
            SUM(status IN ('pending', 'pending-review')) AS pending
         FROM $table
         WHERE project_id = ?";
    $params = [$projectId];
    if ($assigneeId !== null) {
        $sql .= " AND assignee_id = ?";
        $params[] = $assigneeId;
    }
    $rows = workspace_rows(
        $pdo,
        $sql,
        $params
    );

    $row = $rows[0];

    return [
        "total" => (int) $row["total"],
        "approved" => (int) $row["approved"],
        "pending" => (int) $row["pending"]
    ];
}

function workspace_current_run($pdo, $projectId)
{
    $rows = workspace_rows(
        $pdo,
        "SELECT
            r.id,
            r.run_number,
            r.name,
            r.status,
            COUNT(e.id) AS total,
            SUM(e.result = 'passed') AS passed,
            SUM(e.result = 'failed') AS failed,
            SUM(e.result = 'blocked') AS blocked,
            SUM(e.result = 'not-run') AS not_run
         FROM test_runs r
         LEFT JOIN test_run_entries e
            ON e.run_id = r.id
         WHERE r.project_id = ?
         GROUP BY
            r.id,
            r.run_number,
            r.name,
            r.status
         ORDER BY
            (r.status = 'active') DESC,
            CASE
                WHEN r.status = 'active'
                THEN COUNT(e.id)
                ELSE 0
            END DESC,
            r.run_number DESC
         LIMIT 1",
        [$projectId]
    );

    return $rows[0] ?? null;
}

function workspace_attention(
    $kind,
    $count = null,
    $item = null,
    $run = null,
    $defect = null
) {
    return [
        "kind" => $kind,
        "count" => $count,
        "item" => $item,
        "run" => $run,
        "defect" => $defect
    ];
}

function workspace_activity(
    $pdo,
    $projectId,
    $person = null,
    $type = null,
    $limit = 4,
    $cursor = null
) {
    $sql = "SELECT
                a.*,
                u.first_name,
                u.last_name
            FROM activity_logs a
            LEFT JOIN users u
                ON u.id = a.actor_id
                AND a.actor_type = 'person'
            WHERE a.project_id = ?
            AND a.action IN (
                'uploaded',
                'analyzed',
                'flagged',
                'drafted',
                'approved',
                'rejected',
                'edited',
                'started-run',
                'passed',
                'failed',
                'blocked',
                'reported',
                'started-fixing',
                'marked-fixed',
                'marked-invalid',
                'retest-passed',
                'retest-failed',
                'reopened',
                'joined'
            )";

    $params = [$projectId];

    if ($person === "ai") {
        $sql .= " AND a.actor_type = 'ai'";
    } elseif ($person !== null) {
        $sql .= " AND a.actor_type = 'person'
                  AND a.actor_id = ?";
        $params[] = $person;
    }

    if ($type !== null) {
        $condition = match ($type) {
            "srs" => "a.type IN ('srs', 'file')",
            "requirements" => "a.type IN ('requirement', 'requirements')",
            "scenarios" => "a.type IN ('scenario', 'scenarios')",
            "test-cases" => "a.type IN ('test-case', 'test-cases')",
            "runs" => "a.type IN ('run', 'runs')",
            "defects" => "a.type IN ('defect', 'defects')",
            "invalid" => "(a.type = 'invalid' OR a.action = 'marked-invalid')",
            "blocked" => "(a.type = 'blocked' OR a.action = 'blocked')",
            default => "1 = 0"
        };

        $sql .= " AND ($condition)";
    }
    if ($cursor !== null) {
    $sql .= " AND (
        a.created_at < ?
        OR (
            a.created_at = ?
            AND a.id < ?
        )
    )";

    $params[] = $cursor["created_at"];
    $params[] = $cursor["created_at"];
    $params[] = $cursor["id"];
}
    $sql .= " ORDER BY a.created_at DESC, a.id DESC";

    if ($limit !== null) {
        $sql .= " LIMIT " . max(1, (int) $limit);
    }

    $rows = workspace_rows($pdo, $sql, $params);

    $items = [];

    foreach ($rows as $row) {
        if ($row["actor_type"] === "ai") {
            $actor = ["type" => "ai"];
        } else {
            $actor = [
                "type" => "person",
                "id" => (string) $row["actor_id"],
                "name" => trim(
                    $row["first_name"] . " " .
                    $row["last_name"]
                )
            ];
        }

        $category = match ($row["type"]) {
            "requirement" => "requirements",
            "scenario" => "scenarios",
            "test-case" => "test-cases",
            "run" => "runs",
            "defect" => "defects",
            "file" => "srs",
            default => $row["type"]
        };

        $items[] = [
            "id" => "act-" . $row["id"],
            "at" => defect_utc_date($row["created_at"]),
            "actor" => $actor,
            "type" => $category,
            "action" => $row["action"],
            "item" => workspace_item(
                $row["item_type"],
                $row["item_id"],
                $row["item_title"]
            ),
            "count" => $row["item_count"] === null
                ? null
                : (int) $row["item_count"]
        ];
    }

    return $items;
}

function workspace_work_item($type, $id, $title, $extra = [])
{
    return array_merge([
        "item" => workspace_item($type, $id, $title),
        "due" => null,
        "run" => null,
        "assignedBy" => null,
        "openFindings" => null,
        "draftedFor" => null,
        "blockedBy" => null,
        "blockedStep" => null,
        "fixedBy" => null,
        "retest" => null
    ], $extra);
}
function workspace_my_work(
    $pdo,
    $projectId,
    $userId,
    $capabilities
) {
    $groups = [
        "requirements-to-review" => [],
        "drafts-to-approve" => [],
        "tests-to-run" => [],
        "ready-to-run-again" => [],
        "retests" => [],
        "defects-to-fix" => []
    ];

    $hasWorkspace = in_array(
        "workspace",
        $capabilities,
        true
    );

    $canTest = in_array(
        "test",
        $capabilities,
        true
    );

    $canFix = in_array(
        "fix",
        $capabilities,
        true
    );

    // 1. Requirements waiting for review.
    if ($hasWorkspace) {
        $rows = workspace_rows(
            $pdo,
            "SELECT
                s.public_id,
                s.title,
                s.due_date,
                s.assigned_by,
                u.first_name,
                u.last_name,
                (
                    SELECT COUNT(*)
                    FROM requirement_findings f
                    WHERE f.requirement_id = s.id
                    AND f.is_resolved = 0
                ) AS open_findings
             FROM specifications s
             LEFT JOIN users u
                ON u.id = s.assigned_by
             WHERE s.project_id = ?
               AND s.assignee_id = ?
               AND s.status IN ('pending', 'pending-review')             ORDER BY s.public_id",
            [$projectId, $userId]
        );

        foreach ($rows as $row) {
            $groups["requirements-to-review"][] =
                workspace_work_item(
                    "requirement",
                    $row["public_id"],
                    $row["title"],
                    [
                        "due" => $row["due_date"],
                        "openFindings" =>
                            (int) $row["open_findings"],
                        "assignedBy" => defect_person(
                            $row["assigned_by"],
                            $row["first_name"],
                            $row["last_name"]
                        )
                    ]
                );
        }

        // 2. Scenario and test-case drafts.
        $draftTypes = [
            [
                "table" => "scenarios",
                "type" => "scenario",
                "parentTable" => "specifications",
                "parentColumn" => "requirement_id",
                "parentType" => "requirement"
            ],
            [
                "table" => "test_cases",
                "type" => "test-case",
                "parentTable" => "scenarios",
                "parentColumn" => "scenario_id",
                "parentType" => "scenario"
            ]
        ];

        foreach ($draftTypes as $config) {
            $table = $config["table"];
            $parentTable = $config["parentTable"];
            $parentColumn = $config["parentColumn"];

            $rows = workspace_rows(
                $pdo,
                "SELECT
                    d.public_id,
                    d.title,
                    d.due_date,
                    d.assigned_by,
                    u.first_name,
                    u.last_name,
                    p.public_id AS parent_id,
                    p.title AS parent_title
                 FROM $table d
                 JOIN $parentTable p
                    ON p.id = d.$parentColumn
                    AND p.project_id = d.project_id
                 LEFT JOIN users u
                    ON u.id = d.assigned_by
                 WHERE d.project_id = ?
                   AND d.assignee_id = ?
                   AND d.status = 'pending-review'
                 ORDER BY d.public_id",
                [$projectId, $userId]
            );

            foreach ($rows as $row) {
                $groups["drafts-to-approve"][] =
                    workspace_work_item(
                        $config["type"],
                        $row["public_id"],
                        $row["title"],
                        [
                            "due" => $row["due_date"],
                            "assignedBy" => defect_person(
                                $row["assigned_by"],
                                $row["first_name"],
                                $row["last_name"]
                            ),
                            "draftedFor" => workspace_item(
                                $config["parentType"],
                                $row["parent_id"],
                                $row["parent_title"]
                            )
                        ]
                    );
            }
        }
    }

    if ($hasWorkspace && $canTest) {
        // 3 and 4. Tests to run and tests ready again.
        $rows = workspace_rows(
            $pdo,
            "SELECT
                e.result,
                e.due_date,
                e.assigned_by,
                e.blocked_step,
                u.first_name,
                u.last_name,
                tc.public_id,
                tc.title,
                r.run_number,
                r.name AS run_name,
                d.public_id AS defect_id,
                d.title AS defect_title,
                d.status AS defect_status
             FROM test_run_entries e
             JOIN test_runs r
                ON r.id = e.run_id
             JOIN test_cases tc
                ON tc.id = e.test_case_id
                AND tc.project_id = r.project_id
             LEFT JOIN defects d
                ON d.id = e.blocked_defect_id
                AND d.project_id = r.project_id
             LEFT JOIN users u
                ON u.id = e.assigned_by
             WHERE r.project_id = ?
               AND r.status = 'active'
               AND e.assignee_id = ?
               AND (
                    e.result = 'not-run'
                    OR (
                        e.result = 'blocked'
                        AND e.blocked_reason = 'blocked-by-defect'
                        AND d.status = 'closed'
                    )
               )
             ORDER BY r.run_number DESC, tc.public_id",
            [$projectId, $userId]
        );

        foreach ($rows as $row) {
            $extra = [
                "run" => workspace_run(
                    $row["run_number"],
                    $row["run_name"]
                )
            ];

            if ($row["result"] === "not-run") {
                $kind = "tests-to-run";

                $extra["due"] = $row["due_date"];

                $extra["assignedBy"] = defect_person(
                    $row["assigned_by"],
                    $row["first_name"],
                    $row["last_name"]
                );
            } else {
                $kind = "ready-to-run-again";

                $extra["blockedBy"] = workspace_defect(
                    $row["defect_id"],
                    $row["defect_title"],
                    $row["defect_status"]
                );

                $extra["blockedStep"] =
                    $row["blocked_step"] === null
                        ? null
                        : (int) $row["blocked_step"];
            }

            $groups[$kind][] = workspace_work_item(
                "test-case",
                $row["public_id"],
                $row["title"],
                $extra
            );
        }

        // 5. Defects waiting for this person's retest.
        $rows = workspace_rows(
            $pdo,
            "SELECT
                d.id,
                d.public_id,
                d.title,
                tc.public_id AS test_case_id,
                tc.title AS test_case_title,
                u.id AS fixer_id,
                u.first_name,
                u.last_name
             FROM defects d
             LEFT JOIN test_cases tc
                ON tc.id = d.source_test_case_id
                AND tc.project_id = d.project_id
             LEFT JOIN defect_notes n
                ON n.id = (
                    SELECT n2.id
                    FROM defect_notes n2
                    WHERE n2.defect_id = d.id
                      AND n2.kind = 'fix'
                    ORDER BY n2.created_at DESC, n2.id DESC
                    LIMIT 1
                )
             LEFT JOIN users u
                ON u.id = n.author_id
             WHERE d.project_id = ?
               AND (
                    (
                        d.status = 'fixed'
                        AND d.reporter_id = ?
                    )
                    OR (
                        d.status = 'retest'
                        AND ? = (
                            SELECT h.actor_id
                            FROM item_history h
                            WHERE h.project_id = d.project_id
                              AND h.item_type = 'defect'
                              AND h.item_id = d.id
                              AND h.action = 'started-retest'
                            ORDER BY h.created_at DESC, h.id DESC
                            LIMIT 1
                        )
                    )
               )
             ORDER BY d.public_id",
            [$projectId, $userId, $userId]
        );

        foreach ($rows as $row) {
            $groups["retests"][] = workspace_work_item(
                "defect",
                $row["public_id"],
                $row["title"],
                [
                    "fixedBy" => defect_person(
                        $row["fixer_id"],
                        $row["first_name"],
                        $row["last_name"]
                    ),
                    "retest" => workspace_item(
                        "test-case",
                        $row["test_case_id"],
                        $row["test_case_title"]
                    )
                ]
            );
        }
    }

    // 6. Defects assigned to this developer.
    if ($canFix) {
        $rows = workspace_rows(
            $pdo,
            "SELECT public_id, title
             FROM defects
             WHERE project_id = ?
               AND assignee_id = ?
               AND status IN (
                    'open',
                    'in-progress',
                    'reopened'
               )
             ORDER BY public_id",
            [$projectId, $userId]
        );

        foreach ($rows as $row) {
            $groups["defects-to-fix"][] =
                workspace_work_item(
                    "defect",
                    $row["public_id"],
                    $row["title"]
                );
        }
    }

    // Exclude empty groups.
    $result = [];

    foreach ($groups as $kind => $items) {
        if (!empty($items)) {
            $result[] = [
                "kind" => $kind,
                "items" => $items
            ];
        }
    }

    return $result;
}
