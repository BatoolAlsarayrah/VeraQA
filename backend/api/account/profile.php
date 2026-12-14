<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

if (!isset($_SESSION["user_id"])) {
    api_error(
        "unauthenticated",
        "You must sign in first.",
        401
    );
}

$userId = (int) $_SESSION["user_id"];

$data = json_decode(
    file_get_contents("php://input"),
    true
);

$firstName = $data["firstName"] ?? null;
$lastName = $data["lastName"] ?? null;
$email = $data["email"] ?? null;

$fields = [];

if (
    !is_string($firstName) ||
    trim($firstName) === "" ||
    mb_strlen(trim($firstName)) > 50
) {
    $fields["firstName"] =
        "Enter a valid first name.";
}

if (
    !is_string($lastName) ||
    trim($lastName) === "" ||
    mb_strlen(trim($lastName)) > 50
) {
    $fields["lastName"] =
        "Enter a valid last name.";
}

if (
    !is_string($email) ||
    strlen(trim($email)) > 255 ||
    !filter_var(trim($email), FILTER_VALIDATE_EMAIL)
) {
    $fields["email"] =
        "Enter a valid email address.";
}

if (!empty($fields)) {
    api_error(
        "validation",
        "Please correct the highlighted fields.",
        422,
        $fields
    );
}

$firstName = trim($firstName);
$lastName = trim($lastName);
$email = strtolower(trim($email));

try {
    $pdo->beginTransaction();

    // Lock the current user's record.
    $stmt = $pdo->prepare("
        SELECT id
        FROM users
        WHERE id = ?
        FOR UPDATE
    ");

    $stmt->execute([$userId]);

    if (!$stmt->fetch()) {
        $pdo->rollBack();

        api_error(
            "unauthenticated",
            "You must sign in first.",
            401
        );
    }

    // Check whether another account uses the email.
    $stmt = $pdo->prepare("
        SELECT id
        FROM users
        WHERE email = ?
          AND id <> ?
        LIMIT 1
    ");

    $stmt->execute([
        $email,
        $userId
    ]);

    if ($stmt->fetch()) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "email" =>
                    "An account with this email "
                    . "already exists."
            ]
        );
    }

    $stmt = $pdo->prepare("
        UPDATE users
        SET first_name = ?,
            last_name = ?,
            email = ?
        WHERE id = ?
    ");

    $stmt->execute([
        $firstName,
        $lastName,
        $email,
        $userId
    ]);

    $pdo->commit();

    json_response([
        "id" => (string) $userId,
        "firstName" => $firstName,
        "lastName" => $lastName,
        "name" => $firstName . " " . $lastName,
        "email" => $email
    ], 200);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    // Handle simultaneous requests attempting
    // to use the same email address.
    if (
        (int) ($e->errorInfo[1] ?? 0) === 1062
    ) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "email" =>
                    "An account with this email "
                    . "already exists."
            ]
        );
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to update your profile.",
        500
    );

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to update your profile.",
        500
    );
}