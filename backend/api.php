<?php

require_once __DIR__ . "/api/response.php";

// Get the requested route from .htaccess.
$route = trim($_GET["route"] ?? "", "/");
if ($route === "n8n/callback") {
    require __DIR__ . "/api/n8n-callback.php";
    exit;
}

if (preg_match('#^users/([1-9][0-9]*)/avatar$#', $route, $matches)) {
    $avatarUserId = $matches[1];
    require __DIR__ . "/api/users/avatar.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/image$#', $route, $matches)) {
    $projectId = $matches[1];
    require __DIR__ . "/api/projects/image.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/(messages|presence)$#', $route, $matches)) {
    $projectId = $matches[1];
    require __DIR__ . "/api/projects/" . $matches[2] . ".php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/direct-messages(?:/([1-9][0-9]*))?$#', $route, $matches)) {
    $projectId = $matches[1];
    $otherUserId = $matches[2] ?? null;
    require __DIR__ . "/api/projects/direct-messages.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/(counts|members|invitations|invite-candidates)$#', $route, $matches)) {

    $projectId = $matches[1];

    switch ($matches[2]) {

        case "counts":
            require __DIR__ . "/api/projects/counts.php";
            break;

        case "members":
            require __DIR__ . "/api/projects/members.php";
            break;

        case "invitations":
            require __DIR__ . "/api/projects/invite.php";
            break;

        case "invite-candidates":
            require __DIR__ . "/api/projects/invite-candidates.php";
            break;
    }

    exit;
}

if (preg_match('#^invitations/([a-zA-Z0-9_-]+)/(accept|decline)$#', $route, $matches)) {

    $invitationId = $matches[1];

    switch ($matches[2]) {

        case "accept":
            require __DIR__ . "/api/invitations/accept.php";
            break;

        case "decline":
            require __DIR__ . "/api/invitations/decline.php";
            break;
    }

    exit;
}
if (preg_match('#^notifications/([1-9][0-9]*)/read$#', $route, $matches)) {

    $notificationId = $matches[1];

    require __DIR__ . "/api/notifications/read.php";

    exit;
}

// NEW BLOCK — insert here
if (preg_match(
    '#^projects/([1-9][0-9]*)/(srs|requirements/typed)$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];

    switch ($matches[2]) {
        case "srs":
            require __DIR__ . "/api/requirements/upload.php";
            break;

        case "requirements/typed":
            require __DIR__ . "/api/requirements/typed.php";
            break;
    }

    exit;
}
if (preg_match(
    '#^projects/([1-9][0-9]*)/requirements/([a-zA-Z0-9_-]+)/(approve|reject|return-to-review|accept-rewrite)$#',
    $route,
    $matches
)) {

    $projectId = $matches[1];
    $requirementId = $matches[2];

    switch ($matches[3]) {

        case "approve":
            require __DIR__ . "/api/requirements/approve.php";
            break;
        case "accept-rewrite":
            require __DIR__ . "/api/requirements/accept-rewrite.php";
            break;
        case "return-to-review":
            require __DIR__ . "/api/requirements/return-to-review.php";
            break;

        case "reject":
            require __DIR__ . "/api/requirements/reject.php";
            break;
    }

    exit;
}
if (preg_match(
    '#^projects/([1-9][0-9]*)/requirements/([a-zA-Z0-9_-]+)/title$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];
    $requirementId = $matches[2];

    require __DIR__ . "/api/requirements/title.php";
    exit;
}

if (preg_match(
    '#^projects/([1-9][0-9]*)/requirements/([a-zA-Z0-9_-]+)/priority$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];
    $requirementId = $matches[2];

    require __DIR__ . "/api/requirements/priority.php";
    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/requirements/approve-all$#', $route, $matches)) {

    $projectId = $matches[1];

    require __DIR__ . "/api/requirements/approve-all.php";

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/requirements/([a-zA-Z0-9_-]+)/findings/([1-9][0-9]*)/resolve$#', $route, $matches)) {

    $projectId = $matches[1];
    $requirementId = $matches[2];
    $findingNumber = $matches[3];

    require __DIR__ . "/api/requirements/resolve-finding.php";

    exit;
}
// Existing requirements routing
if (preg_match('#^projects/([1-9][0-9]*)/requirements(?:/([a-zA-Z0-9_-]+))?$#', $route, $matches)) {

    $projectId = $matches[1];

    if (isset($matches[2])) {

        $requirementId = $matches[2];

        if ($_SERVER["REQUEST_METHOD"] === "PATCH") {

            require __DIR__ . "/api/requirements/edit.php";

        } else {

            require __DIR__ . "/api/requirements/detail.php";
        }

    } else {

        require __DIR__ . "/api/requirements/index.php";
    }

    exit;
}
if (preg_match(
    '#^jobs/([a-zA-Z0-9_-]+)$#',
    $route,
    $matches
)) {

    $jobId = $matches[1];

    require __DIR__ . "/api/jobs/detail.php";

    exit;
}

if (preg_match(
    '#^projects/([1-9][0-9]*)/jobs$#',
    $route,
    $matches
)) {

    $projectId = $matches[1];

    require __DIR__ . "/api/jobs/index.php";

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/scenarios/generate$#', $route, $matches)) {

    $projectId = $matches[1];

    require __DIR__ . "/api/scenarios/generate.php";

    exit;
}
if ($route === "auth/reset-password") {
    require __DIR__ . "/api/auth/reset-password.php";
    exit;
}
if ($route === "account/notification-settings") {
    require __DIR__
        . "/api/account/notification-settings.php";
    exit;
}
if ($route === "account/password") {
    require __DIR__ . "/api/account/password.php";
    exit;
}
if (preg_match(
    '#^projects/([^/]+)/members/([^/]+)$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];
    $memberId = $matches[2];

    require __DIR__ . "/api/projects/update-member.php";
    exit;
}
if (preg_match(
    '#^projects/([^/]+)/transfer$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/transfer.php";
    exit;
}
if (
    $_SERVER["REQUEST_METHOD"] === "DELETE" &&
    preg_match(
        '#^projects/([^/]+)$#',
        $route,
        $matches
    )
) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/delete.php";
    exit;
}
if (preg_match(
    '#^projects/([^/]+)/requirements/([^/]+)/reanalyze$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];
    $requirementId = $matches[2];

    require __DIR__ . "/api/requirements/reanalyze.php";
    exit;
}

if (preg_match(
    '#^jobs/([^/]+)/cancel$#',
    $route,
    $matches
)) {
    $jobId = $matches[1];

    require __DIR__ . "/api/jobs/cancel.php";
    exit;
}

if (preg_match(
    '#^projects/([1-9][0-9]*)/attachments/([1-9][0-9]*)$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];
    $attachmentId = $matches[2];

    if ($_SERVER["REQUEST_METHOD"] === "DELETE") {
        require __DIR__ . "/api/defects/delete-attachment.php";
    } else {
        require __DIR__ . "/api/defects/attachment.php";
    }
    exit;
}

if (preg_match(
    '#^projects/([^/]+)/attachments$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/defects/upload-attachment.php";
    exit;
}
if (preg_match(
    '#^projects/([^/]+)/assignments$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/assignments.php";
    exit;
}
if (preg_match(
    '#^projects/([^/]+)/reports/export\.csv$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/export-reports.php";
    exit;
}
if (preg_match('#^projects/([^/]+)/activity$#', $route, $matches)) {
    $projectId = $matches[1];
    require __DIR__ . "/api/projects/activity.php";
    exit;
}

if (preg_match('#^projects/([^/]+)/search$#', $route, $matches)) {
    $projectId = $matches[1];
    require __DIR__ . "/api/projects/search.php";
    exit;
}
if (preg_match(
    '#^projects/([^/]+)/reports$#',
    $route,
    $matches
)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/reports.php";
    exit;
}
if ($route === "account/profile") {
    require __DIR__ . "/api/account/profile.php";
    exit;
}
if ($route === "account/avatar") {
    require __DIR__ . "/api/account/avatar.php";
    exit;
}
if ($route === "auth/forgot-password") {
    require __DIR__ . "/api/auth/forgot-password.php";
    exit;
}

if (preg_match('#^auth/reset-password/([^/]+)$#', $route, $matches)) {
    $token = $matches[1];

    require __DIR__ . "/api/auth/validate-reset-token.php";
    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/settings$#', $route, $matches)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/settings.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/traceability$#', $route, $matches)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/traceability.php";
    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/dashboard$#', $route, $matches)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/dashboard.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/my-work$#', $route, $matches)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/projects/my-work.php";
    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)/retest$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/retest.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)/reopen$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/reopen.php";
    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)/mark-invalid$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/mark-invalid.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)/start-retest$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/start-retest.php";
    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)/start-fixing$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/start-fixing.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)/mark-fixed$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/mark-fixed.php";
    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)/assign$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/assign.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/defects/draft$#', $route, $matches)) {
    $projectId = $matches[1];

    require __DIR__ . "/api/defects/draft.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/defects/([a-zA-Z0-9_-]+)$#', $route, $matches)) {
    $projectId = $matches[1];
    $defectId = $matches[2];

    require __DIR__ . "/api/defects/detail.php";
    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/defects$#', $route, $matches)) {
    $projectId = $matches[1];

    if ($_SERVER["REQUEST_METHOD"] === "POST") {
        require __DIR__ . "/api/defects/create.php";
    } else {
        require __DIR__ . "/api/defects/index.php";
    }

    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/runs/([1-9][0-9]*)/tests/([a-zA-Z0-9_-]+)/result$#', $route, $matches)) {

    $projectId = $matches[1];
    $runNumber = $matches[2];
    $testCaseId = $matches[3];

    require __DIR__ . "/api/runs/save-result.php";

    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/runs/([1-9][0-9]*)/tests/([a-zA-Z0-9_-]+)/steps$#', $route, $matches)) {
    $projectId = $matches[1];
    $runNumber = $matches[2];
    $testCaseId = $matches[3];
    require __DIR__ . "/api/runs/edit-test-steps.php";
    exit;
}


if (preg_match('#^projects/([1-9][0-9]*)/runs/([1-9][0-9]*)/tests/([a-zA-Z0-9_-]+)$#', $route, $matches)) {

    $projectId = $matches[1];
    $runNumber = $matches[2];
    $testCaseId = $matches[3];

    require __DIR__ . "/api/runs/test-detail.php";

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/runs/([1-9][0-9]*)/entries/([a-zA-Z0-9_-]+)$#', $route, $matches)) {

    $projectId = $matches[1];
    $runNumber = $matches[2];
    $testCaseId = $matches[3];

    require __DIR__ . "/api/runs/reassign.php";

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/runs/([1-9][0-9]*)/entries$#', $route, $matches)) {

    $projectId = $matches[1];
    $runNumber = $matches[2];

    require __DIR__ . "/api/runs/add-entries.php";

    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/runs/([1-9][0-9]*)$#', $route, $matches)) {

    $projectId = $matches[1];
    $runNumber = $matches[2];

    if ($_SERVER["REQUEST_METHOD"] === "PATCH") {

        require __DIR__ . "/api/runs/close.php";

    } else {

        require __DIR__ . "/api/runs/detail.php";
    }

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/runs$#', $route, $matches)) {

    $projectId = $matches[1];

    if ($_SERVER["REQUEST_METHOD"] === "POST") {

        require __DIR__ . "/api/runs/create.php";

    } else {

        require __DIR__ . "/api/runs/index.php";
    }

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/test-cases/approve-all$#', $route, $matches)) {

    $projectId = $matches[1];

    require __DIR__ . "/api/test-cases/approve-all.php";

    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/test-cases/generate$#', $route, $matches)) {

    $projectId = $matches[1];

    require __DIR__ . "/api/test-cases/generate.php";

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/test-cases/([a-zA-Z0-9_-]+)/priority$#', $route, $matches)) {

    $projectId = $matches[1];

    $testCaseId = $matches[2];

    require __DIR__ . "/api/test-cases/priority.php";

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/test-cases/([a-zA-Z0-9_-]+)/(approve|reject|return-to-review)$#', $route, $matches)) {

    $projectId = $matches[1];

    $testCaseId = $matches[2];

    $action = $matches[3];

    switch ($action) {

        case "approve":

            require __DIR__ . "/api/test-cases/approve.php";

            break;

        case "reject":

            require __DIR__ . "/api/test-cases/reject.php";

            break;

        case "return-to-review":

            require __DIR__ . "/api/test-cases/return-to-review.php";

            break;
    }

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/test-cases(?:/([a-zA-Z0-9_-]+))?$#', $route, $matches)) {

    $projectId = $matches[1];

    if (!isset($matches[2]) && $_SERVER["REQUEST_METHOD"] === "POST") {
        require __DIR__ . "/api/test-cases/create.php";
    } elseif (isset($matches[2])) {

        $testCaseId = $matches[2];

        if ($_SERVER["REQUEST_METHOD"] === "PATCH") {

            require __DIR__ . "/api/test-cases/edit.php";

        } else {

            require __DIR__ . "/api/test-cases/detail.php";
        }

    } else {

        require __DIR__ . "/api/test-cases/index.php";
    }

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/scenarios/approve-all$#', $route, $matches)) {

    $projectId = $matches[1];

    require __DIR__ . "/api/scenarios/approve-all.php";

    exit;
}

if (preg_match('#^projects/([1-9][0-9]*)/scenarios/([a-zA-Z0-9_-]+)/priority$#', $route, $matches)) {

    $projectId = $matches[1];
    $scenarioId = $matches[2];

    require __DIR__ . "/api/scenarios/priority.php";

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/scenarios/([a-zA-Z0-9_-]+)/(approve|reject|return-to-review)$#', $route, $matches)) {
    $projectId = $matches[1];
    $scenarioId = $matches[2];
    $action = $matches[3];

    switch ($action) {

        case "approve":
            require __DIR__ . "/api/scenarios/approve.php";
            break;

        case "reject":
            require __DIR__ . "/api/scenarios/reject.php";
            break;
        case "return-to-review":
            require __DIR__ . "/api/scenarios/return-to-review.php";
            break;
    }
    

    exit;
}
if (preg_match('#^projects/([1-9][0-9]*)/scenarios(?:/([a-zA-Z0-9_-]+))?$#', $route, $matches)) {
    $projectId = $matches[1];

    if (!isset($matches[2]) && $_SERVER["REQUEST_METHOD"] === "POST") {
        require __DIR__ . "/api/scenarios/create.php";
    } elseif (isset($matches[2])) {

        $scenarioId = $matches[2];

        if ($_SERVER["REQUEST_METHOD"] === "PATCH") {
            require __DIR__ . "/api/scenarios/edit.php";
        } else {
            require __DIR__ . "/api/scenarios/detail.php";
        }

    } else {
        require __DIR__ . "/api/scenarios/index.php";
    }

    exit;
}
// Match the route and send the request to its handler.
switch ($route) {

    case "auth/sign-in":
        require __DIR__ . "/api/auth/login.php";
        break;

    case "auth/register":
        require __DIR__ . "/api/auth/register.php";
        break;

    case "session":
        require __DIR__ . "/api/session.php";
        break;

    case "projects":
    if ($_SERVER["REQUEST_METHOD"] === "POST") {
        require __DIR__ . "/api/projects/create.php";
    } else {
        require __DIR__ . "/api/projects/index.php";
    }
    break;

    case "invitations":
    require __DIR__ . "/api/invitations.php";
    break;
    case "auth/sign-out":
    require __DIR__ . "/api/auth/logout.php";
    break;
    case "notifications":
    require __DIR__ . "/api/notifications.php";
    break;
    case "notifications/read-all":
    require __DIR__ . "/api/notifications/read-all.php";
    break;
    default:
        api_error(
            "not_found",
            "The requested endpoint was not found.",
            404
        );
}
