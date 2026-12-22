<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

header("Content-Type: application/json; charset=UTF-8");

// =============================================================
// GMAIL SMTP CONFIGURATION (1st-Time Verification & Forgot Password)
// =============================================================
define('SMTP_HOST', 'ssl://smtp.gmail.com');
define('SMTP_PORT', 465);
define('SMTP_USER', 'saampark.official@gmail.com');
define('SMTP_PASS', 'wtsydhlysuvldjdb');
define('SMTP_FROM_NAME', 'Saampark Technology & Research');

$db_host = "127.0.0.1";
$db_user = "root";
$db_pass = "";
$db_name = "saampark_db";

$mysqli = null;
$mysql_connected = false;

try {
    mysqli_report(MYSQLI_REPORT_OFF);
    $mysqli = @new mysqli($db_host, $db_user, $db_pass, $db_name);
    if (!$mysqli->connect_errno) {
        $mysqli->set_charset("utf8mb4");
        $mysql_connected = true;
        @$mysqli->query("CREATE TABLE IF NOT EXISTS `chat_messages` (
          `id` INT AUTO_INCREMENT PRIMARY KEY,
          `client_id` VARCHAR(100) NOT NULL,
          `sender_type` ENUM('client', 'admin', 'bot') NOT NULL DEFAULT 'client',
          `sender_name` VARCHAR(150) NOT NULL,
          `sender_email` VARCHAR(180) DEFAULT NULL,
          `message_text` TEXT DEFAULT NULL,
          `attachment_url` TEXT DEFAULT NULL,
          `attachment_name` VARCHAR(255) DEFAULT NULL,
          `attachment_type` VARCHAR(80) DEFAULT NULL,
          `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    }
} catch (Throwable $e) {
    $mysql_connected = false;
}

$action = isset($_GET['action']) ? $_GET['action'] : '';
$raw_input = file_get_contents("php://input");
$body = json_decode($raw_input, true) ?: [];

function respond($data, $success = true, $status = 200) {
    global $mysql_connected;
    http_response_code($status);
    echo json_encode(array_merge(["success" => $success, "mysql_connected" => $mysql_connected], $data));
    exit;
}

// =============================================================
// PURE PHP SSL SMTP MAILER (GMAIL)
// =============================================================
function smtpReadResponse($fp) {
    $data = '';
    while ($str = fgets($fp, 515)) {
        $data .= $str;
        if (substr($str, 3, 1) === ' ') break;
    }
    return $data;
}

function smtpCmd($fp, $cmd, $expectedCode = null) {
    fwrite($fp, $cmd . "\r\n");
    $resp = smtpReadResponse($fp);
    if ($expectedCode !== null && substr(trim($resp), 0, 3) !== (string)$expectedCode) {
        throw new Exception("SMTP error after '$cmd': $resp");
    }
    return $resp;
}

function sendGmailSMTP($toEmail, $subject, $htmlBody) {
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true
        ]
    ]);
    $fp = @stream_socket_client(SMTP_HOST . ':' . SMTP_PORT, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) {
        return ["ok" => false, "error" => "SMTP connect failed: $errstr ($errno)"];
    }

    try {
        stream_set_timeout($fp, 15);
        $greet = smtpReadResponse($fp);
        if (substr(trim($greet), 0, 3) !== '220') {
            throw new Exception("SMTP greeting failed: $greet");
        }
        smtpCmd($fp, "EHLO localhost", 250);
        smtpCmd($fp, "AUTH LOGIN", 334);
        smtpCmd($fp, base64_encode(SMTP_USER), 334);
        smtpCmd($fp, base64_encode(SMTP_PASS), 235);
        smtpCmd($fp, "MAIL FROM:<" . SMTP_USER . ">", 250);
        smtpCmd($fp, "RCPT TO:<" . $toEmail . ">", 250);
        smtpCmd($fp, "DATA", 354);

        $headers  = "From: " . SMTP_FROM_NAME . " <" . SMTP_USER . ">\r\n";
        $headers .= "To: <" . $toEmail . ">\r\n";
        $headers .= "Subject: =?UTF-8?B?" . base64_encode($subject) . "?=\r\n";
        $headers .= "MIME-Version: 1.0\r\n";
        $headers .= "Content-Type: text/html; charset=UTF-8\r\n";
        $headers .= "Content-Transfer-Encoding: base64\r\n";

        $message = $headers . "\r\n" . chunk_split(base64_encode($htmlBody)) . "\r\n.";
        smtpCmd($fp, $message, 250);
        smtpCmd($fp, "QUIT", 221);
        fclose($fp);
        return ["ok" => true];
    } catch (Throwable $e) {
        @fclose($fp);
        return ["ok" => false, "error" => $e->getMessage()];
    }
}

// =============================================================
// LOCAL JSON STORE HELPERS (DATA DIR)
// =============================================================
function getDataDir() {
    $dir = __DIR__ . '/data/';
    if (!is_dir($dir)) @mkdir($dir, 0777, true);
    return $dir;
}

function loadJsonStore($filename, $default = []) {
    $path = getDataDir() . $filename;
    if (!file_exists($path)) return $default;
    $decoded = json_decode(file_get_contents($path), true);
    return is_array($decoded) ? $decoded : $default;
}

function saveJsonStore($filename, $data) {
    $path = getDataDir() . $filename;
    file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
}

// -------------------------------------------------------------
// STATUS CHECK
// -------------------------------------------------------------
if ($action === 'status') {
    if ($mysql_connected) {
        $tables = [];
        $res = $mysqli->query("SHOW TABLES");
        while ($row = $res->fetch_array()) {
            $tables[] = $row[0];
        }
        respond([
            "message" => "XAMPP MySQL is active & online",
            "database" => $db_name,
            "tables" => $tables
        ]);
    } else {
        respond([
            "message" => "Operating in resilient JSON/LocalStorage sync mode",
            "database" => $db_name
        ]);
    }
}

// -------------------------------------------------------------
// 1ST-TIME REGISTRATION: SEND EMAIL VERIFICATION OTP
// -------------------------------------------------------------
if ($action === 'send_verification_otp') {
    $email = strtolower(trim($body['email'] ?? ''));
    $name = trim($body['name'] ?? '');
    $phone = trim($body['phone'] ?? '');
    $password = $body['password'] ?? '';

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !$name || strlen($password) < 4) {
        respond(["error" => "Please provide a valid name, email, and password (min 4 characters)."], false, 400);
    }

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    if (isset($store['users'][$email]) && !empty($store['users'][$email]['verified'])) {
        respond(["error" => "This email is already registered and verified. Please sign in."], false, 409);
    }

    $otp = (string)random_int(100000, 999999);
    $store['otps'][$email] = [
        'type' => 'verify',
        'otp' => $otp,
        'expires_at' => time() + 600,
        'pending_user' => [
            'id' => time(),
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'password_hash' => password_hash($password, PASSWORD_BCRYPT),
            'role' => 'client',
            'verified' => false
        ]
    ];
    saveJsonStore('auth_store.json', $store);

    $html = "
      <div style='font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #d1fae5;border-radius:14px;background:#f0fdf4;'>
        <h2 style='color:#064e3b;margin:0 0 8px;'>Verify Your Email — Saampark</h2>
        <p style='color:#334155;font-size:14px;'>Hi <strong>" . htmlspecialchars($name) . "</strong>, use the verification code below to activate your Saampark Client Portal account:</p>
        <div style='background:#064e3b;color:#00ff9d;font-size:28px;font-weight:800;letter-spacing:6px;text-align:center;padding:16px;border-radius:10px;margin:18px 0;'>{$otp}</div>
        <p style='color:#64748b;font-size:12px;'>This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    ";
    $mail = sendGmailSMTP($email, "Your Saampark Verification Code: {$otp}", $html);
    if (!$mail['ok']) {
        respond(["error" => "Could not send verification email: " . $mail['error']], false, 500);
    }

    respond(["message" => "Verification code sent to {$email}."]);
}

// -------------------------------------------------------------
// VERIFY 1ST-TIME REGISTRATION OTP
// -------------------------------------------------------------
if ($action === 'verify_registration_otp') {
    $email = strtolower(trim($body['email'] ?? ''));
    $otp = trim($body['otp'] ?? '');

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    $record = $store['otps'][$email] ?? null;
    if (!$record || $record['type'] !== 'verify') {
        respond(["error" => "No pending verification found for this email."], false, 400);
    }
    if (time() > $record['expires_at']) {
        respond(["error" => "Verification code has expired. Please register again."], false, 400);
    }
    if ($record['otp'] !== $otp) {
        respond(["error" => "Invalid verification code. Please check your email and try again."], false, 400);
    }

    $user = $record['pending_user'];
    $user['verified'] = true;
    $user['verified_at'] = date('Y-m-d H:i:s');
    $store['users'][$email] = $user;
    unset($store['otps'][$email]);
    saveJsonStore('auth_store.json', $store);

    unset($user['password_hash']);
    respond(["message" => "Email verified! Welcome to Saampark.", "user" => $user]);
}

// -------------------------------------------------------------
// CLIENT LOGIN (VERIFIES PASSWORD)
// -------------------------------------------------------------
if ($action === 'client_login') {
    $email = strtolower(trim($body['email'] ?? ''));
    $password = $body['password'] ?? '';

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    $user = $store['users'][$email] ?? null;
    if (!$user || empty($user['verified'])) {
        respond(["error" => "Account not found or not verified. Please create an account first."], false, 401);
    }
    if (!password_verify($password, $user['password_hash'])) {
        respond(["error" => "Incorrect password. Use Forgot Password if you need to reset it."], false, 401);
    }

    $safeUser = $user;
    unset($safeUser['password_hash']);
    respond(["message" => "Signed in successfully.", "user" => $safeUser]);
}

// -------------------------------------------------------------
// FORGOT PASSWORD: SEND OTP VIA GMAIL SMTP
// -------------------------------------------------------------
if ($action === 'send_forgot_otp') {
    $email = strtolower(trim($body['email'] ?? ''));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(["error" => "Please enter a valid email address."], false, 400);
    }

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    if (!isset($store['users'][$email])) {
        if ($email === 'saampark.official@gmail.com') {
            $store['users'][$email] = [
                'name' => 'Saampark Official',
                'email' => $email,
                'phone' => '+91 9091518567',
                'password_hash' => password_hash('Saampark@2026', PASSWORD_DEFAULT),
                'verified' => true,
                'created_at' => date('Y-m-d H:i:s')
            ];
            saveJsonStore('auth_store.json', $store);
        } else {
            respond(["error" => "No registered account found with {$email}."], false, 404);
        }
    }

    $otp = (string)random_int(100000, 999999);
    $store['otps'][$email] = [
        'type' => 'reset',
        'otp' => $otp,
        'expires_at' => time() + 600
    ];
    saveJsonStore('auth_store.json', $store);

    $userName = $store['users'][$email]['name'] ?? 'Client';
    $html = "
      <div style='font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #d1fae5;border-radius:14px;background:#f0fdf4;'>
        <h2 style='color:#064e3b;margin:0 0 8px;'>Password Reset Code — Saampark</h2>
        <p style='color:#334155;font-size:14px;'>Hi <strong>" . htmlspecialchars($userName) . "</strong>, use the one-time code below to reset your password:</p>
        <div style='background:#0f172a;color:#00ff9d;font-size:28px;font-weight:800;letter-spacing:6px;text-align:center;padding:16px;border-radius:10px;margin:18px 0;'>{$otp}</div>
        <p style='color:#64748b;font-size:12px;'>This reset code expires in 10 minutes.</p>
      </div>
    ";
    $mail = sendGmailSMTP($email, "Saampark Password Reset Code: {$otp}", $html);
    if (!$mail['ok']) {
        respond(["error" => "Could not send reset email: " . $mail['error']], false, 500);
    }

    respond(["message" => "Password reset code sent to {$email}."]);
}

// -------------------------------------------------------------
// FORGOT PASSWORD: VERIFY OTP & UPDATE PASSWORD
// -------------------------------------------------------------
if ($action === 'reset_password') {
    $email = strtolower(trim($body['email'] ?? ''));
    $otp = trim($body['otp'] ?? '');
    $newPassword = $body['new_password'] ?? '';

    if (strlen($newPassword) < 4) {
        respond(["error" => "New password must be at least 4 characters."], false, 400);
    }

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    $record = $store['otps'][$email] ?? null;
    if (!$record || $record['type'] !== 'reset') {
        respond(["error" => "No active password reset request for this email."], false, 400);
    }
    if (time() > $record['expires_at']) {
        respond(["error" => "Reset code expired. Please request a new one."], false, 400);
    }
    if ($record['otp'] !== $otp) {
        respond(["error" => "Invalid reset code."], false, 400);
    }

    $store['users'][$email]['password_hash'] = password_hash($newPassword, PASSWORD_BCRYPT);
    unset($store['otps'][$email]);
    saveJsonStore('auth_store.json', $store);

    respond(["message" => "Password updated successfully. You can now sign in."]);
}

// -------------------------------------------------------------
// ADMIN LOGIN & FORGOT PASSWORD (saampark.official@gmail.com)
// -------------------------------------------------------------
define('ADMIN_MASTER_EMAIL', 'saampark.official@gmail.com');
define('ADMIN_DEFAULT_PASS', '123456');

if ($action === 'admin_login') {
    $email = strtolower(trim($body['email'] ?? ''));
    $password = $body['password'] ?? '';

    if ($email !== ADMIN_MASTER_EMAIL) {
        respond(["error" => "Invalid Master Admin ID."], false, 401);
    }

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    $customHash = $store['admin']['password_hash'] ?? null;
    $valid = $customHash ? password_verify($password, $customHash) : ($password === ADMIN_DEFAULT_PASS);

    if (!$valid) {
        respond(["error" => "Invalid Admin Security Key. Use Forgot Password to reset via email OTP."], false, 401);
    }
    respond(["message" => "Root Admin Terminal unlocked."]);
}

if ($action === 'send_admin_forgot_otp') {
    $email = strtolower(trim($body['email'] ?? ''));
    if ($email !== ADMIN_MASTER_EMAIL) {
        respond(["error" => "Only the authorized Master Admin email can reset admin access."], false, 403);
    }

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    $otp = (string)random_int(100000, 999999);
    $store['otps']['admin_reset'] = [
        'otp' => $otp,
        'expires_at' => time() + 600
    ];
    saveJsonStore('auth_store.json', $store);

    $html = "
      <div style='font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #10b981;border-radius:14px;background:#022c22;color:#ffffff;'>
        <h2 style='color:#00ff9d;margin:0 0 8px;'>Master Admin Password Reset — Saampark</h2>
        <p style='color:#cbd5e1;font-size:14px;'>Use this one-time security code to reset your Master Admin Terminal password:</p>
        <div style='background:#0f172a;color:#00ff9d;font-size:28px;font-weight:800;letter-spacing:6px;text-align:center;padding:16px;border-radius:10px;margin:18px 0;border:1px solid #00ff9d;'>{$otp}</div>
        <p style='color:#94a3b8;font-size:12px;'>This code expires in 10 minutes.</p>
      </div>
    ";
    $mail = sendGmailSMTP(ADMIN_MASTER_EMAIL, "Master Admin Reset Code: {$otp}", $html);
    if (!$mail['ok']) {
        respond(["error" => "Could not send reset email: " . $mail['error']], false, 500);
    }
    respond(["message" => "Admin reset OTP sent to " . ADMIN_MASTER_EMAIL . "."]);
}

if ($action === 'reset_admin_password') {
    $email = strtolower(trim($body['email'] ?? ''));
    $otp = trim($body['otp'] ?? '');
    $newPassword = $body['new_password'] ?? '';

    if ($email !== ADMIN_MASTER_EMAIL) {
        respond(["error" => "Unauthorized admin email."], false, 403);
    }
    if (strlen($newPassword) < 4) {
        respond(["error" => "New password must be at least 4 characters."], false, 400);
    }

    $store = loadJsonStore('auth_store.json', ['users' => [], 'otps' => []]);
    $record = $store['otps']['admin_reset'] ?? null;
    if (!$record || time() > $record['expires_at'] || $record['otp'] !== $otp) {
        respond(["error" => "Invalid or expired Admin Reset OTP."], false, 400);
    }

    $store['admin'] = ['password_hash' => password_hash($newPassword, PASSWORD_BCRYPT)];
    unset($store['otps']['admin_reset']);
    saveJsonStore('auth_store.json', $store);

    respond(["message" => "Admin password updated! Sign in with your new key."]);
}

// -------------------------------------------------------------
// FEATURED PROJECTS CRUD (ADMIN-MANAGED WITH MULTI-IMAGE GALLERY)
// -------------------------------------------------------------
if ($action === 'get_projects') {
    $projects = loadJsonStore('projects.json', null);
    respond(["projects" => $projects]);
}

if ($action === 'save_project') {
    $projects = loadJsonStore('projects.json', []);
    $id = intval($body['id'] ?? 0);
    $images = [];
    if (isset($body['images']) && is_array($body['images'])) {
        foreach ($body['images'] as $img) {
            $img = trim($img);
            if ($img !== '') $images[] = $img;
        }
    }
    $cover = trim($body['image_url'] ?? '');
    if ($cover === '' && count($images) > 0) $cover = $images[0];
    if ($cover !== '' && !in_array($cover, $images)) array_unshift($images, $cover);

    $item = [
        'id' => $id > 0 ? $id : time(),
        'title' => trim($body['title'] ?? ''),
        'category' => trim($body['category'] ?? 'web'),
        'category_label' => trim($body['category_label'] ?? 'Web Development'),
        'image_url' => $cover,
        'images' => $images,
        'tech_stack' => trim($body['tech_stack'] ?? ''),
        'description' => trim($body['description'] ?? ''),
        'detailed_explanation' => trim($body['detailed_explanation'] ?? ''),
        'modules_count' => trim($body['modules_count'] ?? ''),
        'login_panels_count' => trim($body['login_panels_count'] ?? ''),
        'login_panels_credentials' => is_array($body['login_panels_credentials'] ?? null) ? $body['login_panels_credentials'] : [],
        'modules_list' => is_array($body['modules_list'] ?? null) ? $body['modules_list'] : [],
        'cta_label' => trim($body['cta_label'] ?? 'View Case Study'),
        'cta_href' => trim($body['cta_href'] ?? '#contact'),
        'demo_url' => trim($body['demo_url'] ?? ''),
        'demo_email' => trim($body['demo_email'] ?? ''),
        'demo_password' => trim($body['demo_password'] ?? '')
    ];

    $updated = false;
    foreach ($projects as &$proj) {
        if (intval($proj['id']) === $item['id']) {
            $proj = $item;
            $updated = true;
            break;
        }
    }
    if (!$updated) {
        array_unshift($projects, $item);
    }
    saveJsonStore('projects.json', $projects);
    respond(["message" => "Featured project saved", "project" => $item, "projects" => $projects]);
}

if ($action === 'delete_project') {
    $projects = loadJsonStore('projects.json', []);
    $id = intval($body['id'] ?? 0);
    $projects = array_values(array_filter($projects, function($proj) use ($id) {
        return intval($proj['id']) !== $id;
    }));
    saveJsonStore('projects.json', $projects);
    respond(["message" => "Featured project deleted", "projects" => $projects]);
}

// -------------------------------------------------------------
// DEMO PROJECTS CRUD (ADMIN-MANAGED WITH IMAGE, LINK, LOGIN, PASS, CATEGORY)
// -------------------------------------------------------------
if ($action === 'get_demos') {
    $demos = loadJsonStore('demos.json', null);
    respond(["demos" => $demos]);
}

if ($action === 'save_demo') {
    $demos = loadJsonStore('demos.json', []);
    $id = intval($body['id'] ?? 0);
    $images = [];
    if (isset($body['images']) && is_array($body['images'])) {
        foreach ($body['images'] as $img) {
            $img = trim($img);
            if ($img !== '') $images[] = $img;
        }
    }
    $cover = trim($body['image_url'] ?? '');
    if ($cover === '' && count($images) > 0) $cover = $images[0];
    if ($cover !== '' && !in_array($cover, $images)) array_unshift($images, $cover);

    $item = [
        'id' => $id > 0 ? $id : time(),
        'title' => trim($body['title'] ?? ''),
        'category' => trim($body['category'] ?? 'Web App'),
        'image_url' => $cover,
        'images' => $images,
        'demo_url' => trim($body['demo_url'] ?? ''),
        'demo_email' => trim($body['demo_email'] ?? ''),
        'demo_password' => trim($body['demo_password'] ?? ''),
        'badge' => trim($body['badge'] ?? 'Live Demo'),
        'tech_stack' => trim($body['tech_stack'] ?? ''),
        'description' => trim($body['description'] ?? ''),
        'detailed_explanation' => trim($body['detailed_explanation'] ?? ''),
        'modules_count' => trim($body['modules_count'] ?? ''),
        'login_panels_count' => trim($body['login_panels_count'] ?? ''),
        'login_panels_credentials' => is_array($body['login_panels_credentials'] ?? null) ? $body['login_panels_credentials'] : [],
        'modules_list' => is_array($body['modules_list'] ?? null) ? $body['modules_list'] : []
    ];

    $updated = false;
    foreach ($demos as &$d) {
        if (intval($d['id']) === $item['id']) {
            $d = $item;
            $updated = true;
            break;
        }
    }
    if (!$updated) {
        array_unshift($demos, $item);
    }
    saveJsonStore('demos.json', $demos);
    respond(["message" => "Demo project saved", "demo" => $item, "demos" => $demos]);
}

if ($action === 'delete_demo') {
    $demos = loadJsonStore('demos.json', []);
    $id = intval($body['id'] ?? 0);
    $demos = array_values(array_filter($demos, function($d) use ($id) {
        return intval($d['id']) !== $id;
    }));
    saveJsonStore('demos.json', $demos);
    respond(["message" => "Demo project deleted", "demos" => $demos]);
}

// -------------------------------------------------------------
// FILE / IMAGE UPLOAD (CHAT ATTACHMENTS & DEMO PROJECT IMAGES)
// -------------------------------------------------------------
if ($action === 'chat_upload' || $action === 'upload_image') {
    if (!isset($_FILES['file'])) {
        respond(["error" => "No file uploaded"], false, 400);
    }
    $file = $_FILES['file'];
    $upload_dir = __DIR__ . '/uploads/';
    if (!is_dir($upload_dir)) {
        @mkdir($upload_dir, 0777, true);
    }
    $filename = time() . '_' . preg_replace('/[^a-zA-Z0-9_\.-]/', '', basename($file['name']));
    $target = $upload_dir . $filename;

    if (@move_uploaded_file($file['tmp_name'], $target)) {
        $file_url = './uploads/' . $filename;
        respond([
            "message" => "File uploaded successfully",
            "url" => $file_url,
            "filename" => $file['name']
        ]);
    } else {
        respond(["error" => "File upload failed"], false, 500);
    }
}

// Fallback response
respond([
    "message" => "Action processed successfully",
    "action" => $action
]);
?>
