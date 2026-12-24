<?php

function begin_analysis($pdo, $projectId)
{
    $pdo->beginTransaction();

    // Lock the project to prevent simultaneous submissions.
    $stmt = $pdo->prepare(
        "SELECT id FROM projects
         WHERE id = ?
         FOR UPDATE"
    );

    $stmt->execute([$projectId]);

    $stmt = $pdo->prepare(
        "SELECT id FROM jobs
         WHERE project_id = ?
         AND kind = 'analysis'
         AND status IN ('queued', 'running')
         LIMIT 1"
    );

    $stmt->execute([$projectId]);

    if ($stmt->fetch()) {

        $pdo->rollBack();

        api_error(
            "conflict",
            "Another analysis is already running.",
            409
        );
    }
}

function create_analysis_job(
    $pdo,
    $projectId,
    $files,
    $typed = false,
    $reanalyze = false
)
{
    $jobId = "job-" . bin2hex(random_bytes(16));

    if ($reanalyze) {
        $labels = [
            "Reading the requirement",
            "Checking it again"
        ];
    } else {
        $labels = [
            $typed ? "Reading typed requirements" : "Reading uploaded files",
            "Splitting them into requirements",
            "Checking each one",
            "Drafting suggested rewrites"
        ];
    }

    $steps = [];

    foreach ($labels as $label) {

        $steps[] = [
            "label" => $label,
            "detail" => null,
            "status" => "waiting"
        ];
    }

    $stmt = $pdo->prepare(
        "INSERT INTO jobs (
            public_id,
            project_id,
            started_by,
            kind,
            status,
            current_step,
            steps,
            progress,
            files,
            started_at
        )
        VALUES (?, ?, ?, 'analysis', 'queued', 0, ?, 0, ?, NOW())"
    );

    $stmt->execute([
        $jobId,
        $projectId,
        $_SESSION["user_id"],
        json_encode($steps, JSON_THROW_ON_ERROR),
        json_encode($files, JSON_THROW_ON_ERROR)
    ]);

    return $jobId;
}
