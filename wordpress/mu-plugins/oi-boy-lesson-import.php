<?php
/**
 * Plugin Name: Oi-Boy Lesson Import
 * Description: Authenticated, collision-safe draft imports with lossless exercise JSON.
 */

function oi_boy_import_permission() {
    return current_user_can('oi_boy_import_content');
}

// Query identity across authors and statuses. Core REST deliberately hides other
// authors' drafts from Contributors; absence from that collection is not absence.
function oi_boy_import_matches($slug) {
    global $wpdb;
    $matches = $wpdb->get_results($wpdb->prepare(
        "SELECT ID, post_name, post_status FROM {$wpdb->posts} WHERE post_type = 'lesson' AND post_name = %s ORDER BY ID",
        $slug
    ));
    if ($wpdb->last_error) throw new RuntimeException('Lesson lookup failed');
    return $matches;
}

function oi_boy_import_lookup($request) {
    try {
        $matches = oi_boy_import_matches($request['slug']);
    } catch (Throwable $error) {
        return oi_boy_import_error('lookup_failed', 'Lesson lookup unavailable.', 503);
    }
    // Fail the entire lookup: hiding an unauthorized match would imply absence
    // and could let the caller attempt a duplicate import.
    foreach ($matches as $post) {
        if (!current_user_can('edit_post', (int) $post->ID)) {
            return oi_boy_import_error('lesson_forbidden', 'This account cannot access the requested lesson.', 403);
        }
    }
    return array_map(function ($post) {
        return array('id' => (int) $post->ID, 'slug' => $post->post_name,
            'status' => $post->post_status,
            'acf' => array('module' => (int) get_post_meta($post->ID, 'module', true)));
    }, $matches);
}

function oi_boy_import_error($code, $message, $status = 409) {
    return new WP_Error($code, $message, array('status' => $status));
}

function oi_boy_import_lesson($request) {
    global $wpdb;
    $data = $request->get_json_params();
    $slug = $data['slug'] ?? '';
    if (!is_string($slug) || !$slug || sanitize_title($slug) !== $slug ||
        !is_string($data['title'] ?? null) || !$data['title'] ||
        !is_string($data['content'] ?? null) || ($data['status'] ?? '') !== 'draft') {
        return oi_boy_import_error('invalid_lesson', 'Expected a canonical slug, title, content and draft status.', 400);
    }
    $acf = $data['acf'] ?? array();
    if (!is_array($acf)) return oi_boy_import_error('invalid_fields', 'Expected an ACF field object.', 400);
    if (!is_int($acf['module'] ?? null) || $acf['module'] < 1 ||
        get_post_type($acf['module']) !== 'module' || get_post_status($acf['module']) !== 'publish' ||
        !is_int($acf['order'] ?? null) || $acf['order'] < 1 ||
        (array_key_exists('youtube_video_id', $acf) && (!is_string($acf['youtube_video_id']) || !preg_match('/^[a-zA-Z0-9_-]{11}$/D', $acf['youtube_video_id'])))) {
        return oi_boy_import_error('invalid_relationship', 'Invalid module, order or video ID.', 400);
    }
    foreach (array('practice', 'quiz') as $field) {
        if (!is_string($acf[$field] ?? null)) {
            return oi_boy_import_error('invalid_exercises', "$field must be a JSON string.", 400);
        }
        $decoded = json_decode($acf[$field]);
        if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded) || !$decoded) {
            return oi_boy_import_error('invalid_exercises', "$field must encode a nonempty exercise list.", 400);
        }
    }
    // Check exact field keys/types before touching a post; configuration drift
    // must fail rather than silently discard exercises or change their format.
    $fields = array('module' => 'field_6b0e36e094999', 'order' => 'field_6b0e372d9499a',
        'youtube_video_id' => 'field_6b0e375d9499b', 'practice' => 'field_6b0e37899499c', 'quiz' => 'field_6b0e37b19499d');
    if (!function_exists('update_field')) return oi_boy_import_error('acf_unavailable', 'ACF is unavailable.', 503);
    $types = array('module' => 'post_object', 'order' => 'number', 'youtube_video_id' => 'text', 'practice' => 'textarea', 'quiz' => 'textarea');
    foreach ($fields as $name => $key) {
        $definition = acf_get_field($key);
        if (!$definition || $definition['name'] !== $name || $definition['type'] !== $types[$name] ||
            ($name === 'module' && $definition['return_format'] !== 'id') ||
            (in_array($name, array('practice', 'quiz'), true) &&
             ($definition['type'] !== 'textarea' || !empty($definition['new_lines'])))) {
            return oi_boy_import_error('acf_configuration', 'Lesson ACF fields do not match the import contract.', 503);
        }
    }
    $engines = $wpdb->get_col($wpdb->prepare(
        'SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (%s, %s)',
        $wpdb->posts, $wpdb->postmeta
    ));
    if (count($engines) !== 2 || array_filter($engines, function ($engine) { return strtolower($engine) !== 'innodb'; })) {
        return oi_boy_import_error('unsafe_storage', 'Import requires transactional posts and postmeta tables.', 503);
    }
    $lock = 'oi-boy-import-' . hash('sha256', $slug);
    // MySQL lock names are limited to 64 characters. Lock is per database + slug.
    $lock = substr(hash('sha256', DB_NAME . $lock), 0, 64);
    if ((int) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 10)', $lock)) !== 1) {
        return oi_boy_import_error('import_busy', 'Lesson import busy. Retry later.', 503);
    }
    $id = null;
    try {
        // The row lock also serializes a concurrent editor publication with this
        // write. Recheck status from the database after acquiring it.
        if ($wpdb->query('START TRANSACTION') === false) throw new RuntimeException('Transaction failed');
        $matches = oi_boy_import_matches($slug);
        // Authorize before revealing collisions, status or module relationships.
        foreach ($matches as $match) {
            if (!current_user_can('edit_post', (int) $match->ID)) {
                return oi_boy_import_error('lesson_forbidden', 'This account cannot access the requested lesson.', 403);
            }
        }
        if (count($matches) > 1) return oi_boy_import_error('ambiguous_lesson', 'Multiple lessons use this slug. Resolve the collision first.');
        $existing = $matches[0] ?? null;
        if ($existing) {
            $id = (int) $existing->ID;
            $status = $wpdb->get_var($wpdb->prepare("SELECT post_status FROM {$wpdb->posts} WHERE ID = %d FOR UPDATE", $id));
            clean_post_cache($id);
            if (!current_user_can('edit_post', $id)) return oi_boy_import_error('lesson_forbidden', 'This account cannot access the requested lesson.', 403);
            if ($status !== 'draft') return oi_boy_import_error('protected_lesson', 'Only draft lessons can be imported.');
            if ((int) get_post_meta($id, 'module', true) !== $acf['module']) {
                return oi_boy_import_error('module_conflict', 'Lesson slug belongs to another module.');
            }
        } else {
            $type = get_post_type_object('lesson');
            if (!$type || !current_user_can($type->cap->create_posts)) {
                return oi_boy_import_error('lesson_create_forbidden', 'This account cannot create lessons.', 403);
            }
        }
        $youtube_video_id = array_key_exists('youtube_video_id', $acf)
            ? $acf['youtube_video_id'] : ($existing ? get_post_meta($id, 'youtube_video_id', true) : '');
        $post = array('post_type' => 'lesson', 'post_title' => $data['title'],
            'post_name' => $slug, 'post_content' => $data['content'], 'post_status' => 'draft');
        if ($existing) $post['ID'] = $id;
        $saved = $existing ? wp_update_post(wp_slash($post), true) : wp_insert_post(wp_slash($post), true);
        if (is_wp_error($saved)) return $saved;
        $id = (int) $saved;
        foreach ($fields as $name => $key) {
            if ($name === 'youtube_video_id' && !array_key_exists($name, $acf)) continue;
            // ACF update_field eventually calls update_metadata(), which unslashes
            // once. Apply the inverse here, at the PHP storage boundary, once.
            update_field($key, wp_slash($acf[$name] ?? ''), $id);
        }
        clean_post_cache($id);
        foreach (array('practice', 'quiz') as $field) {
            if (get_post_meta($id, $field, true) !== $acf[$field]) {
                return oi_boy_import_error('exercise_storage_mismatch', 'Stored exercises failed read-after-write validation.', 500);
            }
        }
        if (filter_var(get_post_meta($id, 'module', true), FILTER_VALIDATE_INT) !== $acf['module'] ||
            filter_var(get_post_meta($id, 'order', true), FILTER_VALIDATE_INT) !== $acf['order'] ||
            get_post_meta($id, 'youtube_video_id', true) !== $youtube_video_id) {
            return oi_boy_import_error('lesson_storage_mismatch', 'Stored lesson module, order or video ID failed read-after-write validation.', 500);
        }
        $stored = get_post($id);
        if (!$stored || $stored->post_type !== 'lesson' || $stored->post_name !== $slug || $stored->post_status !== 'draft') {
            return oi_boy_import_error('identity_mismatch', 'Stored lesson identity changed.', 500);
        }
        if ($wpdb->query('COMMIT') === false) throw new RuntimeException('Commit failed');
        return array('id' => $id, 'slug' => $slug, 'status' => 'draft',
            'operation' => $existing ? 'update' : 'create',
            'acf' => array('module' => $acf['module'], 'practice' => get_post_meta($id, 'practice', true),
                'quiz' => get_post_meta($id, 'quiz', true)));
    } catch (Throwable $error) {
        error_log(wp_json_encode(array('event' => 'lesson_import.failed', 'slug' => $slug, 'lessonId' => $id)));
        return oi_boy_import_error('import_failed', 'Lesson import failed.', 500);
    } finally {
        // No-op after COMMIT; rolls back all early failures, including field writes.
        $wpdb->query('ROLLBACK');
        if ($id) clean_post_cache($id);
        $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $lock));
    }
}

// Resolve modules independently of core REST's author/status visibility filters.
// Existing modules are read-only here; only an absent slug can be created.
function oi_boy_import_module($request) {
    global $wpdb;
    $data = $request->get_json_params();
    $module = $data['module'] ?? null;
    $course_id = $data['courseId'] ?? null;
    $course_slug = $data['courseSlug'] ?? null;
    if (!is_array($module) || !is_string($module['slug'] ?? null) || !strlen($module['slug']) ||
        !is_int($course_id) || $course_id < 1 || !is_string($course_slug) || !$course_slug) {
        return oi_boy_import_error('invalid_module_reference', 'Expected courseId, courseSlug and module.slug.', 422);
    }
    foreach (array('title', 'description', 'order') as $field) {
        if (!array_key_exists($field, $module)) continue;
        $valid = $field === 'order'
            ? is_int($module[$field]) && $module[$field] > 0
            : is_string($module[$field]) && ($field !== 'title' || strlen(trim($module[$field])) > 0);
        if (!$valid) return oi_boy_import_error('invalid_module_metadata', "Invalid module.$field; expected " .
            ($field === 'order' ? 'a positive integer.' : ($field === 'title' ? 'a nonblank string.' : 'a string.')), 422);
    }
    // The workflow resolves an existing course; this endpoint never creates one.
    if (get_post_type($course_id) !== 'course' || get_post_status($course_id) !== 'publish' ||
        get_post_field('post_name', $course_id) !== $course_slug || !current_user_can('read_post', $course_id)) {
        return oi_boy_import_error('course_not_found', 'The specified published course does not exist or is not readable.', 404);
    }
    $engines = $wpdb->get_col($wpdb->prepare(
        'SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (%s, %s)',
        $wpdb->posts, $wpdb->postmeta
    ));
    if (count($engines) !== 2 || array_filter($engines, function ($engine) { return strtolower($engine) !== 'innodb'; })) {
        return oi_boy_import_error('unsafe_storage', 'Module import requires transactional posts and postmeta tables.', 503);
    }
    // Module slugs are globally unique when published. Lock across courses too,
    // and reject a conflicting course instead of accepting WordPress's -2 suffix.
    $slug = $module['slug'];
    $lock = hash('sha256', DB_NAME . ':oi-boy-module:' . $slug);
    if ((int) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 10)', $lock)) !== 1) {
        return oi_boy_import_error('module_import_busy', 'Module import busy. Retry later.', 503);
    }
    $id = null;
    try {
        if ($wpdb->query('START TRANSACTION') === false) throw new RuntimeException('Transaction failed');
        $course = $wpdb->get_row($wpdb->prepare(
            "SELECT post_type, post_name, post_status FROM {$wpdb->posts} WHERE ID = %d FOR UPDATE", $course_id
        ));
        if (!$course || $course->post_type !== 'course' || $course->post_name !== $course_slug || $course->post_status !== 'publish') {
            return oi_boy_import_error('course_changed', 'The specified course is no longer published under this slug.', 409);
        }
        $matches = $wpdb->get_results($wpdb->prepare(
            "SELECT ID, post_status FROM {$wpdb->posts} WHERE post_type = 'module' AND post_name = %s ORDER BY ID FOR UPDATE", $slug
        ));
        if ($wpdb->last_error) throw new RuntimeException('Module lookup failed');
        if (count($matches) > 1) return oi_boy_import_error('ambiguous_module', 'Multiple modules use this slug. Resolve the collision first.');
        $existing = $matches[0] ?? null;
        if ($existing) {
            $id = (int) $existing->ID;
            clean_post_cache($id);
            if ((int) get_post_meta($id, 'course', true) !== $course_id) {
                return oi_boy_import_error('module_course_conflict', 'Module slug belongs to another course. Existing modules are never reassigned.');
            }
            if ($existing->post_status !== 'publish') {
                return oi_boy_import_error('module_not_published', 'The existing module is not published. Publish it explicitly before importing lessons.');
            }
        } else {
            $missing = array();
            foreach (array('title', 'description', 'order') as $field) {
                if (!array_key_exists($field, $module)) $missing[] = 'module.' . $field;
            }
            if ($missing) return oi_boy_import_error('module_metadata_required',
                'Module "' . $slug . '" does not exist in this course. To create it, provide: ' . implode(', ', $missing) . '. Description may be an empty string.', 422);
            if (sanitize_title($slug) !== $slug || strlen($slug) > 200) {
                return oi_boy_import_error('invalid_module_slug', 'New module.slug must be a canonical WordPress slug of at most 200 bytes.', 422);
            }
            $type = get_post_type_object('module');
            if (!$type || !current_user_can($type->cap->create_posts) || !current_user_can($type->cap->publish_posts)) {
                return oi_boy_import_error('module_create_forbidden', 'Creating a published module requires module creation and publication permissions. Existing modules can still be reused.', 403);
            }
            if (!function_exists('update_field')) return oi_boy_import_error('acf_unavailable', 'ACF is unavailable.', 503);
            $fields = array('course' => 'field_6b0e25010faa8', 'order' => 'field_6b0e255a0faa9');
            foreach ($fields as $name => $key) {
                $definition = acf_get_field($key);
                if (!$definition || $definition['name'] !== $name || $definition['type'] !== ($name === 'course' ? 'post_object' : 'number') ||
                    ($name === 'course' && $definition['return_format'] !== 'id')) {
                    return oi_boy_import_error('module_acf_configuration', 'Module ACF fields do not match the import contract.', 503);
                }
            }
            $saved = wp_insert_post(wp_slash(array('post_type' => 'module', 'post_status' => 'publish',
                'post_name' => $slug, 'post_title' => $module['title'], 'post_content' => $module['description'])), true);
            if (is_wp_error($saved)) return $saved;
            $id = (int) $saved;
            update_field($fields['course'], $course_id, $id);
            update_field($fields['order'], $module['order'], $id);
        }
        // Verify stored identity, publication, course and order before allowing a
        // lesson to use this module. Never apply incoming metadata on the reuse path.
        clean_post_cache($id);
        $stored = get_post($id);
        $order = filter_var(get_post_meta($id, 'order', true), FILTER_VALIDATE_INT, array('options' => array('min_range' => 1)));
        if (!$stored || $stored->post_type !== 'module' || $stored->post_name !== $slug || $stored->post_status !== 'publish' ||
            !strlen(trim($stored->post_title)) ||
            (int) get_post_meta($id, 'course', true) !== $course_id || $order === false ||
            (!$existing && $order !== $module['order'])) {
            return oi_boy_import_error('module_verification_failed', 'Stored module identity, title, course relationship or order failed verification.', 502);
        }
        if ($wpdb->query('COMMIT') === false) throw new RuntimeException('Commit failed');
        return array('id' => $id, 'slug' => $slug, 'status' => 'publish', 'operation' => $existing ? 'reuse' : 'create',
            'acf' => array('course' => $course_id, 'order' => $order));
    } catch (Throwable $error) {
        error_log(wp_json_encode(array('event' => 'module_import.failed', 'slug' => $slug, 'courseId' => $course_id, 'moduleId' => $id)));
        return oi_boy_import_error('module_import_failed', 'Module resolution unavailable. No module creation was acknowledged.', 503);
    } finally {
        $wpdb->query('ROLLBACK');
        if ($id) clean_post_cache($id);
        $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $lock));
    }
}

add_action('rest_api_init', function () {
    register_rest_route('oi-boy/v1', '/module-import', array(
        'methods' => 'POST', 'callback' => 'oi_boy_import_module',
        'permission_callback' => 'oi_boy_import_permission',
    ));
    register_rest_route('oi-boy/v1', '/lesson-import', array(
        array('methods' => 'GET', 'callback' => 'oi_boy_import_lookup',
            'permission_callback' => 'oi_boy_import_permission',
            'args' => array('slug' => array('required' => true, 'type' => 'string', 'minLength' => 1))),
        array('methods' => 'POST', 'callback' => 'oi_boy_import_lesson',
            'permission_callback' => 'oi_boy_import_permission'),
    ));
});
