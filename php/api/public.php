<?php
declare(strict_types=1);

/**
 * RVITians Public Read-Only CMS & Availability Endpoint
 * Exposes published social links, Talksy AI availability, company info, services, portfolio, positions, and FAQs.
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
}

$bundle = rvit_public_site_bundle();
$talksy = $bundle['talksy'] ?? [];
unset($talksy['stats']);

rvit_json_response([
    'ok' => true,
    'dbReady' => $bundle['dbReady'],
    'company' => $bundle['company'],
    'socials' => $bundle['socials'],
    'talksy' => $talksy,
    'services' => $bundle['services'],
    'portfolio' => $bundle['portfolio'],
    'positions' => $bundle['positions'],
    'faqs' => $bundle['faqs'],
]);
