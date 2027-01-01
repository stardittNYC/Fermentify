<?php
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
require_once __DIR__ . '/app/koneksi.php';
require_once __DIR__ . '/app/functions.php';

$slug = trim((string) ($_GET['slug'] ?? $_POST['slug'] ?? ''));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $acceptJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')
        || ($_POST['ajax'] ?? '') === '1';

    try {
        if (!BatchSlugExists($koneksi, $slug)) {
            if ($acceptJson) {
                http_response_code(404);
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode(['ok' => false, 'error' => 'Batch not found.']);
                exit;
            }
            header('Location: notes.php?slug=' . urlencode($slug));
            exit;
        }

        $notes = (string) ($_POST['notes'] ?? '');
        UpdateBatchNotes($koneksi, $slug, $notes);

        if ($acceptJson) {
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => true, 'notes' => $notes]);
            exit;
        }

        header('Location: notes.php?slug=' . urlencode($slug) . '&saved=1');
        exit;
    } catch (Throwable $error) {
        error_log('Fermentify notes save error: ' . $error->getMessage());
        if ($acceptJson) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => false, 'error' => 'Could not save notes.']);
            exit;
        }
        header('Location: notes.php?slug=' . urlencode($slug) . '&saved=0');
        exit;
    }
}

$batch = $slug !== '' ? GetBatchBySlug($koneksi, $slug) : null;
$savedFlag = $_GET['saved'] ?? '';
$statusClass = $batch ? strtolower((string) $batch['status']) : '';
$tempDisplay = ($batch && $batch['temperature_c'] !== null)
    ? number_format((float) $batch['temperature_c'], 2, '.', '') . ' °C'
    : '—';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $batch ? htmlspecialchars($batch['batch_name'] . ' — Batch Notes', ENT_QUOTES, 'UTF-8') : 'Batch Not Found — Fermentify' ?></title>
    <link rel="icon" type="image/png" href="assets/images/fermentify-logo.png">
    <link rel="stylesheet" href="assets/css/styles.css">
    <script src="assets/js/script.js" defer></script>
</head>
<body>
    <div class="app-shell">
        <header class="navbar">
            <div class="navbar-inner">
                <a class="navbar-brand" href="index.php" aria-label="Fermentify Home">
                    <span class="navbar-logo-wrap" aria-hidden="true">
                        <img src="assets/images/fermentify-logo.png" alt="" width="28" height="28" decoding="async" class="navbar-logo-img">
                    </span>
                    <span class="navbar-title">Fermentify</span>
                </a>
            </div>
        </header>

        <main class="main-content">
            <section class="notes-page" aria-label="Batch notes">
                <?php if ($batch === null): ?>
                    <div class="notes-status-panel notes-status-panel--error" role="alert">
                        <h1 class="notes-error-title">Batch not found</h1>
                        <p class="notes-error-subtitle">
                            <?= $slug !== ''
                                ? 'We couldn\'t find a fermentation batch for "' . htmlspecialchars($slug, ENT_QUOTES, 'UTF-8') . '".'
                                : 'No fermentation batch was specified.' ?>
                        </p>
                        <a href="index.php" class="notes-back-btn">Back to My Fermentations</a>
                    </div>
                <?php else: ?>
                    <nav class="notes-breadcrumb-wrap" aria-label="Breadcrumb">
                        <div class="notes-breadcrumb">
                            <a href="index.php" class="notes-breadcrumb__link" id="notes-back-link">My Fermentations</a>
                            <span class="notes-breadcrumb__sep" aria-hidden="true">
                                <img src="assets/images/icon-chevron-right.svg" alt="" width="14" height="14" decoding="async">
                            </span>
                            <span class="notes-breadcrumb__current"><?= htmlspecialchars((string) $batch['batch_name'], ENT_QUOTES, 'UTF-8') ?> Notes</span>
                        </div>
                    </nav>

                    <div class="notes-heading-card">
                        <div class="notes-heading-card__top">
                            <h1 class="notes-heading-card__title">
                                <?= htmlspecialchars((string) $batch['batch_name'], ENT_QUOTES, 'UTF-8') ?> — Batch Notes
                            </h1>
                            <span class="status-badge status-badge--<?= htmlspecialchars($statusClass, ENT_QUOTES, 'UTF-8') ?> status-badge--notes">
                                <span class="status-badge__dot" aria-hidden="true"></span>
                                <span><?= htmlspecialchars((string) $batch['status'], ENT_QUOTES, 'UTF-8') ?></span>
                            </span>
                        </div>
                        <p class="notes-heading-card__meta">
                            <?= htmlspecialchars((string) $batch['type'], ENT_QUOTES, 'UTF-8') ?> · <?= htmlspecialchars($tempDisplay, ENT_QUOTES, 'UTF-8') ?>
                        </p>
                    </div>

                    <form
                        method="POST"
                        action="notes.php?slug=<?= urlencode((string) $batch['slug']) ?>"
                        class="notes-editor-card"
                        id="notes-form"
                        data-slug="<?= htmlspecialchars((string) $batch['slug'], ENT_QUOTES, 'UTF-8') ?>"
                    >
                        <input type="hidden" name="slug" value="<?= htmlspecialchars((string) $batch['slug'], ENT_QUOTES, 'UTF-8') ?>">

                        <div class="notes-editor-card__header">
                            <div class="notes-editor-card__titles">
                                <h2 class="notes-editor-card__title">Notes</h2>
                                <p class="notes-editor-card__subtitle">Write anything about this batch</p>
                            </div>
                        </div>

                        <textarea
                            id="notes-textarea"
                            name="notes"
                            rows="1"
                            class="notes-textarea"
                            placeholder="Add tasting notes, pH readings, brine percentage, or daily observations..."
                            aria-label="Notes for <?= htmlspecialchars((string) $batch['batch_name'], ENT_QUOTES, 'UTF-8') ?>"
                        ><?= htmlspecialchars((string) ($batch['notes'] ?? ''), ENT_QUOTES, 'UTF-8') ?></textarea>
                    </form>
                <?php endif; ?>
            </section>
        </main>
    </div>
</body>
</html>
