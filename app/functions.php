<?php

function GetDatas($koneksi)
{
    $query = "SELECT id, batch_name, slug, type, start_date, end_date, temperature_c, status, ingredients
              FROM fermentation_batches
              ORDER BY created_at DESC, id DESC";
    return mysqli_query($koneksi, $query);
}

function BatchSlugExists($koneksi, $slug)
{
    $slug = trim((string) $slug);
    if ($slug === '') {
        return false;
    }

    $query = mysqli_prepare($koneksi, 'SELECT id FROM fermentation_batches WHERE slug = ? LIMIT 1');
    mysqli_stmt_bind_param($query, 's', $slug);
    mysqli_stmt_execute($query);
    $result = mysqli_stmt_get_result($query);
    $exists = mysqli_num_rows($result) > 0;
    mysqli_stmt_close($query);

    return $exists;
}

function GetBatchBySlug($koneksi, $slug)
{
    $slug = trim((string) $slug);
    if ($slug === '') {
        return null;
    }

    $query = mysqli_prepare($koneksi, 'SELECT * FROM fermentation_batches WHERE slug = ? LIMIT 1');
    mysqli_stmt_bind_param($query, 's', $slug);
    mysqli_stmt_execute($query);
    $result = mysqli_stmt_get_result($query);
    $batch = mysqli_fetch_assoc($result) ?: null;
    mysqli_stmt_close($query);

    return $batch;
}

function CreateBatchSlug($koneksi, $name)
{
    $base = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $name), '-'));
    $base = $base !== '' ? $base : 'batch';
    $slug = $base;
    $suffix = 1;

    do {
        $exists = BatchSlugExists($koneksi, $slug);
        if ($exists) {
            $slug = $base . '-' . $suffix++;
        }
    } while ($exists);

    return $slug;
}

function ValidateBatchData($data)
{
    $name = trim((string) ($data['batch_name'] ?? ''));
    $type = trim((string) ($data['type'] ?? ''));
    $status = trim((string) ($data['status'] ?? ''));
    $allowedTypes = ['Vegetable', 'Dairy', 'Beverage', 'Tea', 'Other'];
    $allowedStatuses = ['Planned', 'Ongoing', 'Completed', 'Failed'];

    if ($name === '' || strlen($name) > 150) {
        throw new InvalidArgumentException('Batch name is required and must be 150 characters or less.');
    }
    if (!in_array($type, $allowedTypes, true)) {
        throw new InvalidArgumentException('Please select a valid batch type.');
    }
    if (!in_array($status, $allowedStatuses, true)) {
        throw new InvalidArgumentException('Please select a valid status.');
    }

    $startDate = trim((string) ($data['start_date'] ?? ''));
    $endDate = trim((string) ($data['end_date'] ?? ''));
    $startDate = $startDate !== '' ? $startDate : null;
    $endDate = $endDate !== '' ? $endDate : null;

    foreach (['start_date' => $startDate, 'end_date' => $endDate] as $field => $date) {
        if ($date !== null && (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)
            || !checkdate((int) substr($date, 5, 2), (int) substr($date, 8, 2), (int) substr($date, 0, 4)))) {
            throw new InvalidArgumentException(ucfirst(str_replace('_', ' ', $field)) . ' must be a valid date.');
        }
    }
    if ($startDate !== null && $endDate !== null && $endDate < $startDate) {
        throw new InvalidArgumentException('End date must be on or after start date.');
    }

    $rawTemperature = trim((string) ($data['temperature_c'] ?? ''));
    $temperature = null;
    if ($rawTemperature !== '') {
        if (!is_numeric($rawTemperature) || (float) $rawTemperature < -999.99 || (float) $rawTemperature > 999.99) {
            throw new InvalidArgumentException('Temperature must be a valid number.');
        }
        $temperature = $rawTemperature;
    }

    $ingredients = trim((string) ($data['ingredients'] ?? ''));
    if (strlen($ingredients) > 500) {
        throw new InvalidArgumentException('Ingredients must be 500 characters or less.');
    }
    $ingredients = $ingredients !== '' ? $ingredients : null;

    return [
        'batch_name' => $name,
        'type' => $type,
        'start_date' => $startDate,
        'end_date' => $endDate,
        'temperature_c' => $temperature,
        'status' => $status,
        'ingredients' => $ingredients,
    ];
}

function AddData($koneksi, $data)
{
    $clean = ValidateBatchData($data);
    $notes = trim((string) ($data['notes'] ?? ''));
    $slug = CreateBatchSlug($koneksi, $clean['batch_name']);

    $query = mysqli_prepare(
        $koneksi,
        'INSERT INTO fermentation_batches
            (batch_name, slug, type, start_date, end_date, temperature_c, status, ingredients, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    mysqli_stmt_bind_param(
        $query,
        'sssssssss',
        $clean['batch_name'],
        $slug,
        $clean['type'],
        $clean['start_date'],
        $clean['end_date'],
        $clean['temperature_c'],
        $clean['status'],
        $clean['ingredients'],
        $notes
    );
    $ok = mysqli_stmt_execute($query);
    mysqli_stmt_close($query);

    return $ok;
}

function EditData($koneksi, $data)
{
    $id = (string) ($data['id'] ?? '');
    if (!ctype_digit($id) || (int) $id < 1) {
        throw new InvalidArgumentException('A valid batch id is required.');
    }

    $batchId = (int) $id;
    $clean = ValidateBatchData($data);

    $query = mysqli_prepare(
        $koneksi,
        'UPDATE fermentation_batches
         SET batch_name = ?, type = ?, start_date = ?, end_date = ?, temperature_c = ?, status = ?, ingredients = ?
         WHERE id = ?'
    );
    mysqli_stmt_bind_param(
        $query,
        'sssssssi',
        $clean['batch_name'],
        $clean['type'],
        $clean['start_date'],
        $clean['end_date'],
        $clean['temperature_c'],
        $clean['status'],
        $clean['ingredients'],
        $batchId
    );
    $ok = mysqli_stmt_execute($query);
    mysqli_stmt_close($query);

    return $ok;
}

function UpdateBatchNotes($koneksi, $slug, $notes)
{
    $slug = trim((string) $slug);
    if ($slug === '') {
        throw new InvalidArgumentException('Batch slug is required.');
    }

    $notesValue = (string) $notes;
    $query = mysqli_prepare($koneksi, 'UPDATE fermentation_batches SET notes = ? WHERE slug = ?');
    mysqli_stmt_bind_param($query, 'ss', $notesValue, $slug);
    $ok = mysqli_stmt_execute($query);
    mysqli_stmt_close($query);

    return $ok;
}

function HapusData($koneksi, $id)
{
    if (!ctype_digit((string) $id) || (int) $id < 1) {
        throw new InvalidArgumentException('A valid batch id is required.');
    }

    $query = mysqli_prepare($koneksi, 'DELETE FROM fermentation_batches WHERE id = ?');
    $batchId = (int) $id;
    mysqli_stmt_bind_param($query, 'i', $batchId);
    mysqli_stmt_execute($query);
    $affected = mysqli_stmt_affected_rows($query);
    mysqli_stmt_close($query);

    return $affected > 0;
}
