<?php

const MAIL_MODE = "local";

const FRONTEND_URL = "http://localhost:5173";

require_once __DIR__ . "/storage.php";

define("MAIL_DIRECTORY", STORAGE_DIRECTORY . "/mail");

function send_password_reset_email($email, $token)
{
    $link = FRONTEND_URL
        . "/reset-password/"
        . $token;

    $subject = "Reset your VeraQA password";

    $message =
        "A password reset was requested for your account.\n\n"
        . "Reset your password using this link:\n"
        . $link . "\n\n"
        . "This link expires in one hour and can only "
        . "be used once.\n\n"
        . "If you did not request a password reset, "
        . "you can ignore this message.";

    if (MAIL_MODE === "local") {
        if (!is_dir(MAIL_DIRECTORY)) {
            if (
                !mkdir(MAIL_DIRECTORY, 0700, true) &&
                !is_dir(MAIL_DIRECTORY)
            ) {
                throw new RuntimeException(
                    "Unable to create mail directory."
                );
            }
        }

        $file = MAIL_DIRECTORY
            . "/password-reset-"
            . bin2hex(random_bytes(16))
            . ".txt";

        $content =
            "To: " . $email . "\n"
            . "Subject: " . $subject . "\n\n"
            . $message;

        if (
            file_put_contents(
                $file,
                $content,
                LOCK_EX
            ) === false
        ) {
            throw new RuntimeException(
                "Unable to save reset email."
            );
        }

        return;
    }

    throw new RuntimeException(
        "Email delivery is not configured."
    );
}