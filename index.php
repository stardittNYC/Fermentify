<?php
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
require_once __DIR__ . '/app/koneksi.php';
require_once __DIR__ . '/app/functions.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        if (isset($_POST['submit'])) {
            $saved = AddData($koneksi, $_POST);
            header('Location: index.php?notice=' . ($saved ? 'added' : 'error'));
            exit;
        }

        if (isset($_POST['edit'])) {
            $updated = EditData($koneksi, $_POST);
            header('Location: index.php?notice=' . ($updated ? 'updated' : 'error'));
            exit;
        }

        if (isset($_POST['delete_batch'])) {
            $deleted = HapusData($koneksi, $_POST['id'] ?? '');
            header('Location: index.php?notice=' . ($deleted ? 'deleted' : 'error'));
            exit;
        }
    } catch (InvalidArgumentException $error) {
        error_log('Fermentify form error: ' . $error->getMessage());
        header('Location: index.php?notice=error');
        exit;
    } catch (mysqli_sql_exception $error) {
        error_log('Fermentify database error: ' . $error->getMessage());
        header('Location: index.php?notice=error');
        exit;
    }
}

$notice = $_GET['notice'] ?? '';
$noticeConfig = [
    'added' => [
        'variant' => 'success',
        'title' => 'Batch created',
        'message' => 'Batch berhasil ditambahkan ke jurnal fermentasi.',
    ],
    'updated' => [
        'variant' => 'success',
        'title' => 'Batch updated',
        'message' => 'Perubahan batch berhasil disimpan.',
    ],
    'deleted' => [
        'variant' => 'danger',
        'title' => 'Batch deleted',
        'message' => 'Batch berhasil dihapus secara permanen.',
    ],
    'error' => [
        'variant' => 'danger',
        'title' => 'Action failed',
        'message' => 'Batch gagal diproses. Periksa kembali data atau koneksi database.',
    ],
];
$activeNotice = $noticeConfig[$notice] ?? null;

$datas = GetDatas($koneksi);
$batches = [];
while ($row = mysqli_fetch_assoc($datas)) {
    $batches[] = $row;
}
$number = 0;
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fermentify — My Fermentations</title>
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
            <section class="fermentations-page" aria-label="Fermentations">
                <div class="fermentations-panel">
                    <div class="fermentations-header">
                        <div class="fermentations-header__text">
                            <h1 class="fermentations-header__title">My Fermentations</h1>
                            <p class="fermentations-header__subtitle">
                                Track active cultures, fermentation dates, temperatures, and tasting notes.
                            </p>
                        </div>

                        <button type="button" class="btn-new-batch" id="open-batch-modal">
                            <span class="btn-new-batch__icon" aria-hidden="true">
                                <img src="assets/images/icon-plus.svg" alt="" width="15" height="15" decoding="async">
                            </span>
                            <span>New Batch</span>
                        </button>
                    </div>

                    <div class="fermentations-toolbar" aria-label="Filter fermentations">
                        <div class="fermentations-filters">
                            <div class="custom-select-host" data-select-variant="filter" data-select-prefix="Status">
                                <label class="sr-only" for="status-filter">Filter by status</label>
                                <select id="status-filter" data-custom-select>
                                    <option value="all">All</option>
                                    <option value="planned" data-dot="#cbd5c6">Planned</option>
                                    <option value="ongoing" data-dot="#f9cf7a">Ongoing</option>
                                    <option value="completed" data-dot="#a9cbff">Completed</option>
                                    <option value="failed" data-dot="#ffa8a0">Failed</option>
                                </select>
                            </div>

                            <div class="custom-select-host" data-select-variant="filter" data-select-prefix="Type">
                                <label class="sr-only" for="type-filter">Filter by type</label>
                                <select id="type-filter" data-custom-select>
                                    <option value="all">All</option>
                                    <option value="vegetable">Vegetable</option>
                                    <option value="dairy">Dairy</option>
                                    <option value="beverage">Beverage</option>
                                    <option value="tea">Tea</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            <button type="button" class="btn-clear-filters" id="clear-filters" disabled>Clear</button>
                        </div>

                        <span class="fermentations-count" id="fermentations-count"></span>
                    </div>

                    <div class="empty-state" id="empty-state" hidden>
                        <div class="empty-state__icon-wrap" aria-hidden="true">
                            <img src="assets/images/icon-empty-jar.svg" alt="" width="22" height="22" decoding="async" class="empty-state__icon">
                        </div>
                        <h2 class="empty-state__title" id="empty-state-title">No fermentation batches yet</h2>
                        <p class="empty-state__subtitle" id="empty-state-subtitle">
                            Start your journal by creating your first fermentation batch to track dates, temperature, and tasting notes.
                        </p>
                        <button type="button" class="empty-state__btn empty-state__btn--primary" id="empty-state-action">
                            <span class="empty-state__btn-icon" aria-hidden="true">
                                <img src="assets/images/icon-plus.svg" alt="" width="15" height="15" decoding="async">
                            </span>
                            <span id="empty-state-action-label">New Batch</span>
                        </button>
                    </div>

                    <div class="table-scroll" id="table-scroll" <?= count($batches) === 0 ? 'hidden' : '' ?>>
                        <table class="batches-table">
                            <thead>
                                <tr>
                                    <th scope="col" class="col-index">#</th>
                                    <th scope="col">Batch Name</th>
                                    <th scope="col">Type</th>
                                    <th scope="col">Start Date</th>
                                    <th scope="col">End Date</th>
                                    <th scope="col">Temp (°C)</th>
                                    <th scope="col">Status</th>
                                    <th scope="col">Ingredients</th>
                                    <th scope="col" class="col-notes">Notes</th>
                                </tr>
                            </thead>
                            <tbody id="batch-list">
                                <?php foreach ($batches as $batch): ?>
                                    <?php
                                    $statusClass = strtolower($batch['status']);
                                    $ingredientsText = trim((string) ($batch['ingredients'] ?? ''));
                                    $tempFormatted = $batch['temperature_c'] !== null
                                        ? number_format((float) $batch['temperature_c'], 2, '.', '')
                                        : '';
                                    ?>
                                    <tr
                                        data-id="<?= htmlspecialchars((string) $batch['id'], ENT_QUOTES, 'UTF-8') ?>"
                                        data-slug="<?= htmlspecialchars((string) $batch['slug'], ENT_QUOTES, 'UTF-8') ?>"
                                        data-name="<?= htmlspecialchars((string) $batch['batch_name'], ENT_QUOTES, 'UTF-8') ?>"
                                        data-type="<?= htmlspecialchars((string) $batch['type'], ENT_QUOTES, 'UTF-8') ?>"
                                        data-type-filter="<?= htmlspecialchars(strtolower((string) $batch['type']), ENT_QUOTES, 'UTF-8') ?>"
                                        data-status="<?= htmlspecialchars((string) $batch['status'], ENT_QUOTES, 'UTF-8') ?>"
                                        data-status-filter="<?= htmlspecialchars($statusClass, ENT_QUOTES, 'UTF-8') ?>"
                                        data-start-date="<?= htmlspecialchars((string) ($batch['start_date'] ?? ''), ENT_QUOTES, 'UTF-8') ?>"
                                        data-end-date="<?= htmlspecialchars((string) ($batch['end_date'] ?? ''), ENT_QUOTES, 'UTF-8') ?>"
                                        data-temperature="<?= htmlspecialchars($tempFormatted, ENT_QUOTES, 'UTF-8') ?>"
                                        data-ingredients="<?= htmlspecialchars($ingredientsText, ENT_QUOTES, 'UTF-8') ?>"
                                    >
                                        <td class="col-index"><?= ++$number ?></td>
                                        <td class="col-name"><?= htmlspecialchars((string) $batch['batch_name'], ENT_QUOTES, 'UTF-8') ?></td>
                                        <td class="col-muted"><?= htmlspecialchars((string) $batch['type'], ENT_QUOTES, 'UTF-8') ?></td>
                                        <td class="col-nowrap col-muted"><?= $batch['start_date'] ? date('d/m/Y', strtotime($batch['start_date'])) : '—' ?></td>
                                        <td class="col-nowrap col-muted"><?= $batch['end_date'] ? date('d/m/Y', strtotime($batch['end_date'])) : '—' ?></td>
                                        <td class="col-nowrap col-temp"><?= $tempFormatted !== '' ? $tempFormatted : '—' ?></td>
                                        <td>
                                            <span class="status-badge status-badge--<?= htmlspecialchars($statusClass, ENT_QUOTES, 'UTF-8') ?>">
                                                <span class="status-badge__dot" aria-hidden="true"></span>
                                                <span><?= htmlspecialchars((string) $batch['status'], ENT_QUOTES, 'UTF-8') ?></span>
                                            </span>
                                        </td>
                                        <td class="col-ingredients"><?= $ingredientsText !== '' ? htmlspecialchars($ingredientsText, ENT_QUOTES, 'UTF-8') : '—' ?></td>
                                        <td class="col-notes">
                                            <div class="col-notes__inner">
                                                <a href="notes.php?slug=<?= urlencode((string) $batch['slug']) ?>" class="notes-open-pill">Open</a>
                                                <div class="row-kebab-slot">
                                                    <button
                                                        type="button"
                                                        class="kebab-menu__trigger"
                                                        aria-label="Actions for <?= htmlspecialchars((string) $batch['batch_name'], ENT_QUOTES, 'UTF-8') ?>"
                                                        aria-expanded="false"
                                                        aria-controls="kebab-popover"
                                                    >
                                                        <span class="kebab-menu__trigger-icon-wrap" aria-hidden="true">
                                                            <img src="assets/images/icon-kebab.svg" alt="" width="32" height="15" decoding="async" class="kebab-menu__trigger-icon">
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>

                    <nav class="pagination" id="pagination" aria-label="Batch pages"></nav>
                </div>
            </section>
        </main>
    </div>

    <div id="kebab-popover" popover="auto" class="kebab-menu__popover" aria-label="Row actions">
        <button type="button" class="kebab-menu__item kebab-menu__item--edit" id="kebab-edit-btn">
            <span class="kebab-menu__item-icon-wrap" aria-hidden="true">
                <img src="assets/images/icon-edit.svg" alt="" width="15" height="15" decoding="async" class="kebab-menu__item-icon">
            </span>
            <span>Edit</span>
        </button>
        <button type="button" class="kebab-menu__item kebab-menu__item--delete" id="kebab-delete-btn">
            <span class="kebab-menu__item-icon-wrap" aria-hidden="true">
                <img src="assets/images/icon-delete.svg" alt="" width="15" height="15" decoding="async" class="kebab-menu__item-icon">
            </span>
            <span>Delete</span>
        </button>
    </div>

    <dialog id="batch-dialog" class="modal-dialog batch-modal" closedby="any" aria-labelledby="batch-modal-title">
        <div class="batch-modal__header">
            <div class="batch-modal__title-group">
                <h1 id="batch-modal-title" class="batch-modal__title">New Batch</h1>
                <p id="batch-modal-subtitle" class="batch-modal__subtitle">Add a new fermentation batch to your journal.</p>
            </div>
            <button type="button" class="batch-modal__close" id="close-batch-modal" aria-label="Close dialog">
                <span class="batch-modal__close-icon-wrap" aria-hidden="true">
                    <img src="assets/images/icon-close.svg" alt="" width="16" height="16" decoding="async" class="batch-modal__close-icon">
                </span>
            </button>
        </div>

        <form id="batch-form" class="batch-modal__form" method="POST" novalidate>
            <input type="hidden" name="id" id="batch-id" value="">

            <label class="batch-modal__field">
                <span class="batch-modal__label">Batch Name</span>
                <input
                    id="batch-name-input"
                    name="batch_name"
                    type="text"
                    class="batch-modal__input"
                    placeholder="e.g. Kimchi Batch #01"
                    required
                    maxlength="150"
                    autofocus
                >
            </label>

            <div class="batch-modal__row">
                <div class="batch-modal__field">
                    <label class="batch-modal__label" for="batch-type-input">Type</label>
                    <div class="custom-select-host" data-select-variant="form" data-select-placeholder="Select type">
                        <select id="batch-type-input" name="type" data-custom-select required>
                            <option value="Vegetable">Vegetable</option>
                            <option value="Dairy">Dairy</option>
                            <option value="Beverage">Beverage</option>
                            <option value="Tea">Tea</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                </div>

                <label class="batch-modal__field">
                    <span class="batch-modal__label">Temperature (°C)</span>
                    <input
                        id="batch-temp-input"
                        name="temperature_c"
                        type="text"
                        inputmode="decimal"
                        class="batch-modal__input"
                        placeholder="e.g. 18.00"
                    >
                </label>
            </div>

            <div class="batch-modal__field">
                <label class="batch-modal__label" for="batch-status-input">Status</label>
                <div class="custom-select-host" data-select-variant="form" data-select-placeholder="Select status">
                    <select id="batch-status-input" name="status" data-custom-select required>
                        <option value="Planned" data-dot="#cbd5c6">Planned</option>
                        <option value="Ongoing" data-dot="#f9cf7a">Ongoing</option>
                        <option value="Completed" data-dot="#a9cbff">Completed</option>
                        <option value="Failed" data-dot="#ffa8a0">Failed</option>
                    </select>
                </div>
            </div>

            <div class="batch-modal__row">
                <div class="date-picker" data-date-picker>
                    <label class="date-picker__label" for="batch-start-trigger">Start Date</label>
                    <input id="batch-start-input" name="start_date" type="hidden" value="">
                    <button
                        type="button"
                        id="batch-start-trigger"
                        class="date-picker__trigger"
                        aria-haspopup="dialog"
                        aria-expanded="false"
                        aria-controls="date-picker-popover"
                    >
                        <span class="date-picker__icon-wrap" aria-hidden="true">
                            <img src="assets/images/icon-calendar.svg" alt="" width="14" height="14" decoding="async" class="date-picker__icon">
                        </span>
                        <span class="date-picker__text date-picker__text--placeholder">Pick a date</span>
                    </button>
                </div>

                <div class="date-picker" data-date-picker>
                    <label class="date-picker__label" for="batch-end-trigger">End Date</label>
                    <input id="batch-end-input" name="end_date" type="hidden" value="">
                    <button
                        type="button"
                        id="batch-end-trigger"
                        class="date-picker__trigger"
                        aria-haspopup="dialog"
                        aria-expanded="false"
                        aria-controls="date-picker-popover"
                    >
                        <span class="date-picker__icon-wrap" aria-hidden="true">
                            <img src="assets/images/icon-calendar.svg" alt="" width="14" height="14" decoding="async" class="date-picker__icon">
                        </span>
                        <span class="date-picker__text date-picker__text--placeholder">Pick a date</span>
                    </button>
                </div>
            </div>

            <label class="batch-modal__field">
                <span class="batch-modal__label">Ingredients</span>
                <input
                    id="batch-ingredients-input"
                    name="ingredients"
                    type="text"
                    class="batch-modal__input"
                    placeholder="e.g. Cabbage, Salt"
                    maxlength="500"
                >
            </label>

            <label class="batch-modal__field" id="notes-field-wrap">
                <span class="batch-modal__label">Notes</span>
                <textarea
                    id="batch-notes-input"
                    name="notes"
                    rows="1"
                    class="batch-modal__textarea"
                    placeholder="Add a note about this batch"
                ></textarea>
            </label>

            <p id="batch-form-error" class="batch-modal__submit-error" role="alert" hidden></p>

            <footer class="batch-modal__footer">
                <button type="button" class="batch-modal__btn batch-modal__btn--cancel" id="cancel-batch">Cancel</button>
                <button type="submit" class="batch-modal__btn batch-modal__btn--submit" id="batch-submit-btn" name="submit">Save Batch</button>
            </footer>
        </form>

        <div id="date-picker-popover" popover="manual" class="date-picker__popover" aria-label="Calendar">
            <input
                type="text"
                class="date-picker__manual-input"
                id="date-picker-manual"
                placeholder="DD/MM/YYYY"
                aria-label="Date input in DD/MM/YYYY format"
            >

            <div class="date-picker__nav">
                <span class="date-picker__month-label" id="date-picker-month"></span>

                <div class="date-picker__nav-actions">
                    <button type="button" class="date-picker__today-btn" id="date-picker-today">Today</button>
                    <button type="button" class="date-picker__nav-btn" id="date-picker-prev" aria-label="Previous month">
                        <span class="date-picker__nav-icon-wrap" aria-hidden="true">
                            <img src="assets/images/icon-cal-prev.svg" alt="" width="24" height="24" decoding="async" class="date-picker__icon">
                        </span>
                    </button>
                    <button type="button" class="date-picker__nav-btn" id="date-picker-next" aria-label="Next month">
                        <span class="date-picker__nav-icon-wrap" aria-hidden="true">
                            <img src="assets/images/icon-cal-next.svg" alt="" width="24" height="24" decoding="async" class="date-picker__icon">
                        </span>
                    </button>
                </div>
            </div>

            <div class="date-picker__weekdays" aria-hidden="true">
                <span class="date-picker__weekday">Su</span>
                <span class="date-picker__weekday">Mo</span>
                <span class="date-picker__weekday">Tu</span>
                <span class="date-picker__weekday">We</span>
                <span class="date-picker__weekday">Th</span>
                <span class="date-picker__weekday">Fr</span>
                <span class="date-picker__weekday">Sa</span>
            </div>

            <div class="date-picker__grid" id="date-picker-grid" role="grid"></div>

            <div class="date-picker__footer">
                <button type="button" class="date-picker__clear-btn" id="date-picker-clear">Clear</button>
            </div>
        </div>
    </dialog>

    <dialog id="delete-dialog" class="modal-dialog delete-modal" closedby="any" aria-labelledby="delete-modal-title" aria-describedby="delete-modal-desc">
        <div class="delete-modal__header">
            <h1 id="delete-modal-title" class="delete-modal__title">Delete Batch?</h1>
            <button type="button" class="delete-modal__close" id="close-delete-modal" aria-label="Close dialog">
                <span class="delete-modal__close-icon-wrap" aria-hidden="true">
                    <img src="assets/images/icon-close.svg" alt="" width="16" height="16" decoding="async" class="delete-modal__close-icon">
                </span>
            </button>
        </div>

        <p id="delete-modal-desc" class="delete-modal__body">
            Are you sure you want to delete
            <strong id="delete-batch-name" class="delete-modal__batch-name">this batch</strong>?
            All observations and notes will be permanently removed. This action cannot be undone.
        </p>

        <form method="POST" id="delete-form" class="delete-modal__footer">
            <input type="hidden" name="id" id="delete-batch-id" value="">
            <button type="button" class="delete-modal__btn delete-modal__btn--cancel" id="cancel-delete" autofocus>Cancel</button>
            <button type="submit" class="delete-modal__btn delete-modal__btn--delete" name="delete_batch">Delete</button>
        </form>
    </dialog>

    <?php if ($activeNotice !== null): ?>
        <div class="toast-stack" id="toast-stack" role="region" aria-label="Notifications">
            <div
                class="toast-card toast-card--<?= htmlspecialchars($activeNotice['variant'], ENT_QUOTES, 'UTF-8') ?>"
                id="notice-toast"
                role="status"
                aria-live="polite"
            >
                <span class="toast-card__icon-wrap" aria-hidden="true">
                    <img
                        src="assets/images/<?= $activeNotice['variant'] === 'success' ? 'icon-toast-check.svg' : 'icon-toast-error.svg' ?>"
                        alt=""
                        width="12"
                        height="12"
                        decoding="async"
                        class="toast-card__icon"
                    >
                </span>
                <div class="toast-card__body">
                    <div class="toast-card__title"><?= htmlspecialchars($activeNotice['title'], ENT_QUOTES, 'UTF-8') ?></div>
                    <div class="toast-card__message"><?= htmlspecialchars($activeNotice['message'], ENT_QUOTES, 'UTF-8') ?></div>
                </div>
                <button type="button" class="toast-card__close" id="close-toast" aria-label="Dismiss notification">
                    <img src="assets/images/icon-toast-close.svg" alt="" width="14" height="14" decoding="async" class="toast-card__close-icon">
                </button>
            </div>
        </div>
    <?php endif; ?>
</body>
</html>
