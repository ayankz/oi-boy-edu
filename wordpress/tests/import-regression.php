<?php
// Runs only against the disposable compose database.
$_SERVER['HTTP_HOST'] = 'localhost';
$_SERVER['REQUEST_URI'] = '/';
define('WP_SITEURL', 'http://localhost');
define('WP_HOME', 'http://localhost');
define('WP_INSTALLING', true);
require '/var/www/html/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/upgrade.php';
if (!is_blog_installed()) {
    wp_install('Import tests', 'tester', 'tests@example.invalid', false, '', 'local-test-only');
    update_option('siteurl', 'http://localhost');
    update_option('home', 'http://localhost');
}
if (DB_NAME !== 'oi_boy_import_test') throw new RuntimeException('Refusing non-test database');
require_once WP_PLUGIN_DIR . '/advanced-custom-fields/acf.php';
acf()->init();
register_post_type('lesson', array('public' => true, 'show_in_rest' => true, 'rest_base' => 'lessons'));
register_post_type('module', array('public' => true, 'show_in_rest' => true, 'rest_base' => 'modules'));
register_post_type('course', array('public' => true));
acf_add_local_field_group(array('key' => 'group_import_module', 'title' => 'Module Details',
    'fields' => array(
        array('key' => 'field_6b0e25010faa8', 'name' => 'course', 'label' => 'Course', 'type' => 'post_object', 'return_format' => 'id'),
        array('key' => 'field_6b0e255a0faa9', 'name' => 'order', 'label' => 'Order', 'type' => 'number')),
    'location' => array(array(array('param' => 'post_type', 'operator' => '==', 'value' => 'module')))));
$fields = array();
foreach (array('module' => 'field_6b0e36e094999', 'order' => 'field_6b0e372d9499a',
    'youtube_video_id' => 'field_6b0e375d9499b', 'practice' => 'field_6b0e37899499c', 'quiz' => 'field_6b0e37b19499d') as $name => $key) {
    $fields[] = array('key' => $key, 'name' => $name, 'label' => $name,
        'type' => in_array($name, array('practice', 'quiz')) ? 'textarea' : ($name === 'order' ? 'number' : ($name === 'module' ? 'post_object' : 'text')),
        'new_lines' => '', 'return_format' => 'id');
}
acf_add_local_field_group(array('key' => 'group_6b0e36e03cb1f', 'title' => 'Lesson Details', 'show_in_rest' => 1,
    'fields' => $fields, 'location' => array(array(array('param' => 'post_type', 'operator' => '==', 'value' => 'lesson')))));
function check($value, $message) { if (!$value) throw new RuntimeException($message); echo "PASS $message\n"; }
function request_import($data, $route = '/oi-boy/v1/lesson-import') {
    $request = new WP_REST_Request('POST', $route);
    $request->set_header('Content-Type', 'application/json');
    $request->set_body(json_encode($data, JSON_UNESCAPED_UNICODE));
    return rest_do_request($request);
}
function payload($slug, $module) {
    // Deliberately includes JSON escape sequences, Unicode, HTML-like text and NUL.
    $exercise = array('id' => 'one', 'type' => 'single_choice', 'level' => 'A1',
        'instruction' => 'Choose', 'question' => 'Say "hello" at C:\\new\\test — Māori 日本語 😀 <tag> \'apostrophe\'',
        'options' => array('is', 'are'), 'correctAnswer' => 'is', 'explanation' => "Line\nTab\tNUL\0");
    return array('title' => 'Test "lesson"', 'slug' => $slug, 'content' => '<p>Explanation</p>', 'status' => 'draft',
        'acf' => array('module' => $module, 'order' => 1,
            'practice' => json_encode(array($exercise), JSON_UNESCAPED_UNICODE),
            'quiz' => json_encode(array($exercise))));
}
if (($argv[1] ?? '') === 'publish') {
    wp_set_current_user((int) $argv[2]);
    $wpdb->query('START TRANSACTION');
    $wpdb->get_var($wpdb->prepare("SELECT post_status FROM {$wpdb->posts} WHERE ID = %d FOR UPDATE", (int) $argv[3]));
    wp_update_post(array('ID' => (int) $argv[3], 'post_status' => 'publish'));
    echo "locked\n"; flush();
    usleep(300000);
    $wpdb->query('COMMIT');
    exit;
}
if (($argv[1] ?? '') === 'worker') {
    wp_set_current_user((int) $argv[2]);
    $result = request_import(payload($argv[3], (int) $argv[4]));
    echo json_encode(array('status' => $result->get_status(), 'data' => $result->get_data()));
    exit;
}
$admin = get_user_by('login', 'tester')->ID;
$contributor = wp_insert_user(array('user_login' => 'importer-' . uniqid(), 'user_pass' => 'local-only', 'role' => 'contributor'));
get_user_by('id', $admin)->add_cap('oi_boy_import_content');
get_user_by('id', $contributor)->add_cap('oi_boy_import_content');
$unauthorized = wp_insert_user(array('user_login' => 'unauthorized-' . uniqid(), 'user_pass' => 'local-only', 'role' => 'contributor'));
wp_set_current_user($admin);
$module = wp_insert_post(array('post_type' => 'module', 'post_status' => 'publish', 'post_title' => 'Test module'));
$slug = 'regression-' . uniqid();
$data = payload($slug, $module);
wp_set_current_user(0);
check(request_import($data)->get_status() === 401, 'unauthenticated import rejected');
wp_set_current_user($unauthorized);
check(request_import($data)->get_status() === 403 && count(oi_boy_import_matches($slug)) === 0,
    'contributor without import capability cannot create a lesson');
wp_set_current_user($contributor);
$first = request_import($data);
check($first->get_status() === 200, 'authorized contributor can create a draft');
$id = $first->get_data()['id'];
check(get_post_meta($id, 'practice', true) === $data['acf']['practice'], 'quotes, backslashes, Unicode and control characters survive ACF storage');
check(get_post_meta($id, 'quiz', true) === $data['acf']['quiz'], 'escaped Unicode survives ACF storage');
$read = new WP_REST_Request('GET', '/wp/v2/lessons/' . $id);
$read->set_query_params(array('context' => 'edit', 'acf_format' => 'light'));
$stored = rest_do_request($read)->get_data();
check($stored['acf']['practice'] === $data['acf']['practice'] && $stored['acf']['quiz'] === $data['acf']['quiz'],
    'independent authenticated REST read returns byte-identical exercises');
// Demonstrate the old failure against the real ACF/metadata stack.
update_field('field_6b0e37899499c', $data['acf']['practice'], $id);
$lost = get_post_meta($id, 'practice', true);
json_decode($lost);
check($lost !== $data['acf']['practice'] && json_last_error() !== JSON_ERROR_NONE, 'original unslashed ACF write loses JSON escapes');
$data['title'] = 'Updated';
$again = request_import($data);
check($again->get_data()['id'] === $id && $again->get_data()['operation'] === 'update', 'draft reimport keeps the same ID');
check(count(oi_boy_import_matches($slug)) === 1 && get_post($id)->post_title === 'Updated', 'reimport updates without duplicates');
// Reproduce the production failure: admin-owned draft invisible to Contributor.
wp_set_current_user($admin);
$adminData = payload($slug . '-admin', $module);
$adminId = request_import($adminData)->get_data()['id'];
wp_set_current_user($contributor);
$r = new WP_REST_Request('GET', '/wp/v2/lessons');
$r->set_query_params(array('slug' => $adminData['slug'], 'status' => 'publish,draft'));
check(rest_do_request($r)->get_data() === array(), 'core REST hides another author draft from Contributor (original bug)');
$r = new WP_REST_Request('GET', '/oi-boy/v1/lesson-import');
$r->set_query_params(array('slug' => $adminData['slug']));
$denied = rest_do_request($r);
check($denied->get_status() === 403 && $denied->get_data()['code'] === 'lesson_forbidden' &&
    array_keys($denied->get_data()) === array('code', 'message', 'data'),
    'import lookup denies another author draft without exposing lesson metadata');
check(request_import($adminData)->get_status() === 403 && count(oi_boy_import_matches($adminData['slug'])) === 1,
    'unauthorized draft update fails explicitly without duplicating');
wp_set_current_user($admin);
// An editor can reimport another author's draft without resetting editorial fields.
$excerpt = 'Keep this editorial excerpt.';
wp_update_post(array('ID' => $adminId, 'post_excerpt' => $excerpt));
$editor = wp_insert_user(array('user_login' => 'editor-' . uniqid(), 'user_pass' => 'local-only', 'role' => 'editor'));
get_user_by('id', $editor)->add_cap('oi_boy_import_content');
wp_set_current_user($editor);
$editorData = $adminData;
$editorData['title'] = 'Updated by editor';
$edited = request_import($editorData);
check($edited->get_status() === 200 && $edited->get_data()['id'] === $adminId &&
    $edited->get_data()['operation'] === 'update' && get_post($adminId)->post_title === $editorData['title'],
    'authorized editor can reimport another author draft');
check((int) get_post($adminId)->post_author === (int) $admin && get_post($adminId)->post_excerpt === $excerpt,
    'editor reimport preserves the original author and excerpt');
wp_set_current_user($admin);
$privateSlug = $slug . '-private';
$privateId = wp_insert_post(array('post_type' => 'lesson', 'post_status' => 'private',
    'post_name' => $privateSlug, 'post_title' => 'Private lesson'));
update_field('field_6b0e36e094999', $module, $privateId);
foreach (array(0, $unauthorized, $contributor) as $user) {
    wp_set_current_user($user);
    $r = new WP_REST_Request('GET', '/oi-boy/v1/lesson-import');
    $r->set_query_params(array('slug' => $privateSlug));
    $denied = rest_do_request($r);
    check($denied->get_status() === ($user === 0 ? 401 : 403) &&
        array_keys($denied->get_data()) === array('code', 'message', 'data'),
        'unauthorized user ' . $user . ' cannot access private lesson metadata through import lookup');
    $r = new WP_REST_Request('GET', '/wp/v2/lessons/' . $privateId);
    $r->set_query_params(array('context' => 'edit', 'acf_format' => 'light'));
    $denied = rest_do_request($r);
    check($denied->get_status() === ($user === 0 ? 401 : 403) &&
        array_keys($denied->get_data()) === array('code', 'message', 'data'),
        'unauthorized user ' . $user . ' cannot access private lesson metadata through core REST');
}
wp_set_current_user($admin);
wp_update_post(array('ID' => $id, 'post_status' => 'publish'));
$before = get_post($id)->to_array();
$meta = get_post_meta($id);
check(request_import($data)->get_status() === 409, 'published lesson update rejected at the server');
check(get_post($id)->to_array() === $before && get_post_meta($id) === $meta, 'published post and exercises remain unchanged');
wp_set_current_user($contributor);
$r = new WP_REST_Request('GET', '/oi-boy/v1/lesson-import');
$r->set_query_params(array('slug' => $slug));
check(rest_do_request($r)->get_status() === 403, 'import lookup denies published lesson without edit permission');
// Simulate a storage filter corrupting the JSON: must roll back, never acknowledge.
$corrupt = function ($value, $key) { return $key === 'practice' ? stripslashes($value) : $value; };
add_filter('sanitize_post_meta_practice', $corrupt, 10, 2);
$brokenSlug = $slug . '-corruption';
check(request_import(payload($brokenSlug, $module))->get_status() === 500, 'read-after-write detects storage corruption');
remove_filter('sanitize_post_meta_practice', $corrupt);
check(count(oi_boy_import_matches($brokenSlug)) === 0, 'failed write rolls back new lesson and metadata');
// Publication can win between initial lookup and acquiring the post row lock.
wp_set_current_user($admin);
$race = payload($slug . '-publication', $module);
$raceId = request_import($race)->get_data()['id'];
$process = proc_open(array(PHP_BINARY, __FILE__, 'publish', (string) $admin, (string) $raceId),
    array(1 => array('pipe', 'w'), 2 => array('pipe', 'w')), $pipes, '/var/www/html');
check(trim(fgets($pipes[1])) === 'locked', 'publisher holds the post row lock');
$race['title'] = 'Must not overwrite publication';
check(request_import($race)->get_status() === 409, 'import rechecks published status after waiting for row lock');
fclose($pipes[1]); fclose($pipes[2]); proc_close($process);
clean_post_cache($raceId);
check(get_post_status($raceId) === 'publish' && get_post($raceId)->post_title !== $race['title'], 'concurrent publication is preserved');
wp_set_current_user($contributor);
// Simultaneous first imports must converge on one ID.
$workers = array();
for ($i = 0; $i < 4; $i++) {
    $process = proc_open(array(PHP_BINARY, __FILE__, 'worker', (string) $contributor, $slug . '-parallel', (string) $module),
        array(1 => array('pipe', 'w'), 2 => array('pipe', 'w')), $pipes, '/var/www/html');
    $workers[] = array($process, $pipes);
}
$ids = array();
foreach ($workers as [$process, $pipes]) {
    $output = stream_get_contents($pipes[1]); $errors = stream_get_contents($pipes[2]);
    fclose($pipes[1]); fclose($pipes[2]);
    check(proc_close($process) === 0, 'parallel import worker exits cleanly: ' . $errors);
    $result = json_decode($output, true);
    check(($result['status'] ?? 0) === 200, 'parallel import succeeds' . (($result['status'] ?? 0) === 200 ? '' : ': ' . $output));
    $ids[] = $result['data']['id'];
}
check(count(array_unique($ids)) === 1 && count(oi_boy_import_matches($slug . '-parallel')) === 1, 'concurrent imports create exactly one lesson');
// Bug 4: module resolution reuses published modules or creates them with explicit metadata and permissions.
wp_set_current_user($admin);
$courseSlug = $slug . '-course';
$course = wp_insert_post(array('post_type' => 'course', 'post_status' => 'publish',
    'post_name' => $courseSlug, 'post_title' => 'Test course'));
update_field('field_6b0e25010faa8', $course, $module);
update_field('field_6b0e255a0faa9', 1, $module);
$moduleBefore = get_post($module)->to_array();
$moduleMeta = get_post_meta($module);
$moduleData = array('courseId' => $course, 'courseSlug' => $courseSlug,
    'module' => array('slug' => get_post_field('post_name', $module)));
wp_set_current_user($contributor);
$resolved = request_import($moduleData, '/oi-boy/v1/module-import');
check($resolved->get_status() === 200 && $resolved->get_data()['id'] === $module &&
    $resolved->get_data()['operation'] === 'reuse', 'authorized importer reuses an existing module without creation metadata');
check(get_post($module)->to_array() === $moduleBefore && get_post_meta($module) === $moduleMeta,
    'reusing a module preserves its content and metadata');
$moduleData['module'] = array('slug' => $slug . '-new-module', 'title' => 'New "module"',
    'description' => '<p>Module description</p>', 'order' => 2);
foreach (array('title', 'description', 'order') as $field) {
    $missing = $moduleData;
    unset($missing['module'][$field]);
    $rejected = request_import($missing, '/oi-boy/v1/module-import');
    check($rejected->get_status() === 422 && $rejected->get_data()['code'] === 'module_metadata_required',
        'missing module.' . $field . ' is rejected');
}
foreach (array($unauthorized, $contributor) as $user) {
    wp_set_current_user($user);
    $rejected = request_import($moduleData, '/oi-boy/v1/module-import');
    check($rejected->get_status() === 403 && $rejected->get_data()['code'] ===
        ($user === $contributor ? 'module_create_forbidden' : 'rest_forbidden'),
        'user ' . $user . ' cannot create a module without required import and publication permissions');
}
$moduleIds = function () use ($wpdb, $moduleData) {
    return $wpdb->get_col($wpdb->prepare(
        "SELECT ID FROM {$wpdb->posts} WHERE post_type = 'module' AND post_name LIKE %s ORDER BY ID",
        $wpdb->esc_like($moduleData['module']['slug']) . '%'));
};
check($moduleIds() === array(), 'rejected module imports leave no modules behind');
wp_set_current_user($admin);
$created = request_import($moduleData, '/oi-boy/v1/module-import');
check($created->get_status() === 200 && $created->get_data()['operation'] === 'create', 'authorized publisher creates a missing module');
$createdId = $created->get_data()['id'];
$createdPost = get_post($createdId);
check($createdPost->post_status === 'publish' && $createdPost->post_name === $moduleData['module']['slug'] &&
    $createdPost->post_title === $moduleData['module']['title'] && $createdPost->post_content === $moduleData['module']['description'] &&
    (int) get_post_meta($createdId, 'course', true) === $course && (int) get_post_meta($createdId, 'order', true) === 2,
    'created module stores the requested content, course and order');
$repeated = request_import($moduleData, '/oi-boy/v1/module-import');
check($repeated->get_status() === 200 && $repeated->get_data()['id'] === $createdId &&
    $repeated->get_data()['operation'] === 'reuse' && array_map('intval', $moduleIds()) === array($createdId),
    'repeated module imports reuse the same ID without duplicate or suffixed modules');
echo "WordPress " . get_bloginfo('version') . ' / ACF ' . ACF_VERSION . " integration regressions passed\n";
