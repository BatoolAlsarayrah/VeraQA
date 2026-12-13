
<?php

// Send a JSON response and stop execution.
function json_response($data, $status = 200)
{
    http_response_code($status);
    header("Content-Type: application/json; charset=utf-8");

    echo json_encode($data);
    exit;
}

// Send an API error using the format defined in API.md.
function api_error($code, $message, $status = 400, $fields = null)
{
    $error = [
        "code" => $code,
        "message" => $message
    ];

    if ($fields !== null) {
        $error["fields"] = $fields;
    }

    json_response([
        "error" => $error
    ], $status);
}
