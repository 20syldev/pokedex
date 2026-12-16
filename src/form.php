<?php

require_once __DIR__ . '/session.php';

// Marks a request that came by dex-api/site/, under the one path the rate limiting rule covers (see formAddress())
const FORM_ENDPOINT = true;

// Without accounts there is nothing to limit: the forms post to the files of the course
if (!accountsEnabled()) {
    http_response_code(404);
    exit;
}
