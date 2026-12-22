<?php
// Dedicated /admin route for Saampark Technology & Research
$html = file_get_contents(__DIR__ . '/../index.html');
if ($html === false) {
    http_response_code(500);
    echo 'Unable to load application.';
    exit;
}

// Ensure relative assets (./imageLogo/..., ./api.php) resolve from root /
// and flag the frontend to launch directly into the Admin Terminal login.
$inject = "<base href=\"/\">\n<script>window.STR_IS_ADMIN_ROUTE = true;</script>";
$html = preg_replace('/<head([^>]*)>/i', "<head$1>\n" . $inject, $html, 1);

header('Content-Type: text/html; charset=UTF-8');
echo $html;
