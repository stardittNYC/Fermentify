document.addEventListener("DOMContentLoaded", () => {
    const batchList = document.getElementById("batch-list");
    if (batchList) {
        initFermentationsPage(batchList);
    }

    const notesForm = document.getElementById("notes-form");
    if (notesForm) {
        initNotesPage(notesForm);
    }

    initToast();
});

function autoSizeTextarea(textarea, minHeight) {
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.max(minHeight, textarea.scrollHeight)}px`;
}

function enableLightDismissFallback(dialog) {
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (event) => {
        const rect = dialog.getBoundingClientRect();
        return (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
        );
    };

    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (event) => {
        pressedOutside = isOutside(event);
    });
    dialog.addEventListener("pointerup", (event) => {
        if (pressedOutside && isOutside(event)) {
            dialog.close();
        }
    });
}

function initCustomSelects() {
    const hosts = document.querySelectorAll(".custom-select-host");
    const instances = new Map();
    let openInstance = null;

    function closeInstance(instance, restoreFocus = false) {
        if (!instance || !instance.isOpen) return;
        instance.isOpen = false;
        instance.root.classList.remove("is-open");
        instance.chevron.classList.remove("is-rotated");
        instance.trigger.setAttribute("aria-expanded", "false");
        instance.trigger.removeAttribute("aria-activedescendant");
        instance.menu.hidden = true;
        if (openInstance === instance) openInstance = null;
        if (restoreFocus) instance.trigger.focus();
    }

    function closeAll(restoreFocus = false) {
        if (openInstance) {
            closeInstance(openInstance, restoreFocus);
        }
    }

    hosts.forEach((host) => {
        const select = host.querySelector("select[data-custom-select]");
        if (!select) return;

        const variant = host.dataset.selectVariant || "form";
        const prefix = host.dataset.selectPrefix || "";
        const placeholder = host.dataset.selectPlaceholder || "Select...";

        select.hidden = true;
        select.tabIndex = -1;

        const root = document.createElement("div");
        root.className = `custom-select custom-select--${variant}`;

        const control = document.createElement("div");
        control.className = "custom-select__control";

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "custom-select__trigger";
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");
        const listboxId = `${select.id || "select"}-listbox`;
        trigger.setAttribute("aria-controls", listboxId);

        const valueWrap = document.createElement("span");
        valueWrap.className = "custom-select__value";

        let filterIconWrap = null;
        if (variant === "filter") {
            filterIconWrap = document.createElement("span");
            filterIconWrap.className = "custom-select__icon-wrap";
            filterIconWrap.setAttribute("aria-hidden", "true");
            const filterImg = document.createElement("img");
            filterImg.src = "assets/images/icon-filter.svg";
            filterImg.alt = "";
            filterImg.className = "custom-select__icon";
            filterIconWrap.append(filterImg);
        }

        const valueDot = document.createElement("span");
        valueDot.className = "custom-select__dot";
        valueDot.setAttribute("aria-hidden", "true");
        valueDot.hidden = true;

        const textWrap = document.createElement("span");
        textWrap.className = "custom-select__text";

        const chevronWrap = document.createElement("span");
        chevronWrap.className = "custom-select__chevron-wrap";
        chevronWrap.setAttribute("aria-hidden", "true");
        const chevronImg = document.createElement("img");
        chevronImg.src = "assets/images/icon-chevron.svg";
        chevronImg.alt = "";
        chevronImg.className = "custom-select__icon";
        chevronWrap.append(chevronImg);

        valueWrap.append(
            ...(filterIconWrap ? [filterIconWrap] : []),
            valueDot,
            textWrap
        );
        trigger.append(valueWrap, chevronWrap);

        const menu = document.createElement("ul");
        menu.id = listboxId;
        menu.setAttribute("role", "listbox");
        menu.className = "custom-select__menu";
        menu.tabIndex = -1;
        menu.hidden = true;

        control.append(trigger, menu);
        root.append(control);
        host.append(root);

        const instance = {
            select,
            variant,
            prefix,
            placeholder,
            root,
            trigger,
            valueDot,
            textWrap,
            chevron: chevronWrap,
            menu,
            isOpen: false,
            activeIndex: -1,
            optionEls: [],
        };

        function setActive(index) {
            instance.activeIndex = index;
            instance.optionEls.forEach((li, idx) => {
                li.classList.toggle("is-active", idx === index);
            });
            const activeEl = instance.optionEls[index];
            if (activeEl) {
                trigger.setAttribute("aria-activedescendant", activeEl.id);
                activeEl.scrollIntoView({ block: "nearest" });
            }
        }

        function renderOptions() {
            const options = Array.from(select.options);
            const selectedOption = options[select.selectedIndex] || null;
            const dotColor = selectedOption?.dataset.dot || "";

            if (variant === "form" && dotColor) {
                valueDot.style.backgroundColor = dotColor;
                valueDot.hidden = false;
            } else {
                valueDot.hidden = true;
            }

            textWrap.replaceChildren();
            if (variant === "filter") {
                if (prefix) {
                    const prefixSpan = document.createElement("span");
                    prefixSpan.className = "custom-select__prefix";
                    prefixSpan.textContent = `${prefix}: `;
                    textWrap.append(prefixSpan);
                }
                const labelSpan = document.createElement("span");
                labelSpan.textContent = selectedOption ? selectedOption.textContent : placeholder;
                textWrap.append(labelSpan);
                textWrap.classList.remove("custom-select__text--placeholder");
            } else {
                textWrap.textContent = selectedOption ? selectedOption.textContent : placeholder;
                textWrap.classList.toggle("custom-select__text--placeholder", !selectedOption);
            }

            menu.replaceChildren();
            instance.optionEls = options.map((opt, idx) => {
                const isSelected = idx === select.selectedIndex;
                const li = document.createElement("li");
                li.id = `${listboxId}-option-${idx}`;
                li.setAttribute("role", "option");
                li.setAttribute("aria-selected", String(isSelected));
                li.className = `custom-select__option${isSelected ? " is-selected" : ""}`;

                const main = document.createElement("span");
                main.className = "custom-select__option-main";

                if (opt.dataset.dot) {
                    const dot = document.createElement("span");
                    dot.className = "custom-select__dot";
                    dot.style.backgroundColor = opt.dataset.dot;
                    dot.setAttribute("aria-hidden", "true");
                    main.append(dot);
                }

                const labelSpan = document.createElement("span");
                labelSpan.className = "custom-select__option-label";
                labelSpan.textContent = opt.textContent;
                main.append(labelSpan);
                li.append(main);

                if (isSelected) {
                    const checkWrap = document.createElement("span");
                    checkWrap.className = "custom-select__check-wrap";
                    checkWrap.setAttribute("aria-hidden", "true");
                    const checkImg = document.createElement("img");
                    checkImg.src = "assets/images/icon-check-gold.svg";
                    checkImg.alt = "";
                    checkImg.className = "custom-select__icon";
                    checkWrap.append(checkImg);
                    li.append(checkWrap);
                }

                li.addEventListener("mouseenter", () => setActive(idx));
                li.addEventListener("mousedown", (event) => {
                    event.preventDefault();
                    select.value = opt.value;
                    renderOptions();
                    closeInstance(instance, true);
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                });

                menu.append(li);
                return li;
            });
        }

        function open() {
            if (openInstance && openInstance !== instance) {
                closeInstance(openInstance, false);
            }
            instance.isOpen = true;
            openInstance = instance;
            root.classList.add("is-open");
            chevronWrap.classList.add("is-rotated");
            trigger.setAttribute("aria-expanded", "true");
            menu.hidden = false;
            const startIdx = select.selectedIndex >= 0 ? select.selectedIndex : 0;
            setActive(startIdx);
        }

        trigger.addEventListener("click", () => {
            if (instance.isOpen) {
                closeInstance(instance, false);
            } else {
                open();
            }
        });

        trigger.addEventListener("keydown", (event) => {
            const count = instance.optionEls.length;
            if (!instance.isOpen) {
                if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
                    event.preventDefault();
                    open();
                }
                return;
            }

            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closeInstance(instance, true);
            } else if (event.key === "ArrowDown" && count > 0) {
                event.preventDefault();
                setActive((instance.activeIndex + 1) % count);
            } else if (event.key === "ArrowUp" && count > 0) {
                event.preventDefault();
                setActive(instance.activeIndex <= 0 ? count - 1 : instance.activeIndex - 1);
            } else if (event.key === "Home" && count > 0) {
                event.preventDefault();
                setActive(0);
            } else if (event.key === "End" && count > 0) {
                event.preventDefault();
                setActive(count - 1);
            } else if ((event.key === "Enter" || event.key === " ") && instance.activeIndex >= 0) {
                event.preventDefault();
                const opt = select.options[instance.activeIndex];
                if (opt) {
                    select.value = opt.value;
                    renderOptions();
                    closeInstance(instance, true);
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                }
            } else if (event.key === "Tab") {
                closeInstance(instance, false);
            }
        });

        select.addEventListener("change", renderOptions);
        renderOptions();
        instances.set(select, { ...instance, sync: renderOptions });
    });

    document.addEventListener("mousedown", (event) => {
        if (openInstance && !openInstance.root.contains(event.target)) {
            closeInstance(openInstance, false);
        }
    });

    return {
        sync(select) {
            instances.get(select)?.sync();
        },
        hasOpen() {
            return Boolean(openInstance);
        },
        closeAll,
    };
}

function initDatePickers() {
    const popover = document.getElementById("date-picker-popover");
    if (!popover) return { sync() {}, hasOpen: () => false, close() {} };

    const manualInput = document.getElementById("date-picker-manual");
    const monthLabel = document.getElementById("date-picker-month");
    const todayBtn = document.getElementById("date-picker-today");
    const prevBtn = document.getElementById("date-picker-prev");
    const nextBtn = document.getElementById("date-picker-next");
    const grid = document.getElementById("date-picker-grid");
    const clearBtn = document.getElementById("date-picker-clear");

    const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const supportsPopover = typeof popover.showPopover === "function";

    const fields = new Map();
    let activeField = null;
    let viewYear = new Date().getFullYear();
    let viewMonth = new Date().getMonth();

    const pad2 = (n) => String(n).padStart(2, "0");
    const formatIso = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

    function parseIso(iso) {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || "").trim());
        if (!match) return null;
        const year = Number(match[1]);
        const monthIndex = Number(match[2]) - 1;
        const day = Number(match[3]);
        const dt = new Date(year, monthIndex, day);
        if (dt.getFullYear() !== year || dt.getMonth() !== monthIndex || dt.getDate() !== day) {
            return null;
        }
        return { year, monthIndex, day };
    }

    function isoToDisplay(iso) {
        const parts = parseIso(iso);
        return parts ? `${pad2(parts.day)}/${pad2(parts.monthIndex + 1)}/${parts.year}` : "";
    }

    function parseDisplayDate(text) {
        const trimmed = text.trim();
        if (!trimmed) return "";
        const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
        if (!match) return null;
        const day = Number(match[1]);
        const monthIndex = Number(match[2]) - 1;
        const year = Number(match[3]);
        if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
        const dt = new Date(year, monthIndex, day);
        if (dt.getFullYear() !== year || dt.getMonth() !== monthIndex || dt.getDate() !== day) {
            return null;
        }
        return formatIso(year, monthIndex, day);
    }

    function updateFieldDisplay(field) {
        const display = isoToDisplay(field.input.value);
        field.textEl.textContent = display || "Pick a date";
        field.textEl.classList.toggle("date-picker__text--placeholder", !display);
    }

    function positionPopover() {
        if (!activeField) return;
        const rect = activeField.trigger.getBoundingClientRect();
        const popWidth = popover.offsetWidth || 312;
        const popHeight = popover.offsetHeight || 340;
        const margin = 8;
        const gap = 6;

        const spaceBelow = window.innerHeight - rect.bottom - margin;
        const spaceAbove = rect.top - margin;
        const top =
            spaceBelow >= popHeight + gap || spaceBelow >= spaceAbove
                ? Math.min(rect.bottom + gap, window.innerHeight - popHeight - margin)
                : Math.max(margin, rect.top - popHeight - gap);

        const left = Math.max(margin, Math.min(rect.left, window.innerWidth - popWidth - margin));
        popover.style.top = `${Math.max(margin, top)}px`;
        popover.style.left = `${left}px`;
    }

    function renderCalendar() {
        monthLabel.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
        const now = new Date();
        const todayIso = formatIso(now.getFullYear(), now.getMonth(), now.getDate());
        const selectedIso = activeField ? activeField.input.value : "";
        const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

        grid.replaceChildren();
        for (let i = 0; i < 42; i += 1) {
            const dt = new Date(viewYear, viewMonth, 1 - firstWeekday + i);
            const y = dt.getFullYear();
            const m = dt.getMonth();
            const d = dt.getDate();
            const iso = formatIso(y, m, d);

            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = "date-picker__cell";
            if (y !== viewYear || m !== viewMonth) cell.classList.add("is-outside");
            if (iso === todayIso) cell.classList.add("is-today");
            if (iso === selectedIso) cell.classList.add("is-selected");
            cell.textContent = String(d);
            cell.setAttribute("aria-label", isoToDisplay(iso));
            cell.setAttribute("aria-pressed", String(iso === selectedIso));

            cell.addEventListener("click", () => {
                if (!activeField) return;
                activeField.input.value = iso;
                updateFieldDisplay(activeField);
                close(true);
            });
            grid.append(cell);
        }
    }

    function isOpen() {
        return supportsPopover
            ? popover.matches(":popover-open")
            : popover.classList.contains("is-open");
    }

    function close(restoreFocus = false) {
        if (!activeField && !isOpen()) return;
        const prevTrigger = activeField?.trigger;
        if (activeField) {
            activeField.root.classList.remove("is-open");
            activeField.trigger.setAttribute("aria-expanded", "false");
            activeField = null;
        }
        if (supportsPopover) {
            if (popover.matches(":popover-open")) popover.hidePopover();
        } else {
            popover.classList.remove("is-open");
        }
        if (restoreFocus) prevTrigger?.focus();
    }

    function open(field) {
        if (activeField === field && isOpen()) {
            close(false);
            return;
        }
        close(false);
        activeField = field;
        field.root.classList.add("is-open");
        field.trigger.setAttribute("aria-expanded", "true");

        const parsed = parseIso(field.input.value);
        if (parsed) {
            viewYear = parsed.year;
            viewMonth = parsed.monthIndex;
        } else {
            const now = new Date();
            viewYear = now.getFullYear();
            viewMonth = now.getMonth();
        }
        manualInput.value = isoToDisplay(field.input.value);
        renderCalendar();

        if (supportsPopover) {
            popover.showPopover();
        } else {
            popover.classList.add("is-open");
        }
        positionPopover();
    }

    function commitManualInput() {
        if (!activeField) return;
        const parsed = parseDisplayDate(manualInput.value);
        if (parsed === "") {
            activeField.input.value = "";
            updateFieldDisplay(activeField);
            manualInput.value = "";
            renderCalendar();
            return;
        }
        if (parsed) {
            const parts = parseIso(parsed);
            if (parts) {
                viewYear = parts.year;
                viewMonth = parts.monthIndex;
            }
            activeField.input.value = parsed;
            updateFieldDisplay(activeField);
            manualInput.value = isoToDisplay(parsed);
            renderCalendar();
            return;
        }
        manualInput.value = isoToDisplay(activeField.input.value);
    }

    document.querySelectorAll("[data-date-picker]").forEach((root) => {
        const input = root.querySelector('input[type="hidden"]');
        const trigger = root.querySelector(".date-picker__trigger");
        const textEl = root.querySelector(".date-picker__text");
        if (!input || !trigger || !textEl) return;

        const field = { root, input, trigger, textEl };
        fields.set(input, field);
        updateFieldDisplay(field);

        trigger.addEventListener("click", () => open(field));
    });

    prevBtn.addEventListener("click", () => {
        if (viewMonth === 0) {
            viewYear -= 1;
            viewMonth = 11;
        } else {
            viewMonth -= 1;
        }
        renderCalendar();
        positionPopover();
    });

    nextBtn.addEventListener("click", () => {
        if (viewMonth === 11) {
            viewYear += 1;
            viewMonth = 0;
        } else {
            viewMonth += 1;
        }
        renderCalendar();
        positionPopover();
    });

    todayBtn.addEventListener("click", () => {
        if (!activeField) return;
        const now = new Date();
        const todayIso = formatIso(now.getFullYear(), now.getMonth(), now.getDate());
        viewYear = now.getFullYear();
        viewMonth = now.getMonth();
        activeField.input.value = todayIso;
        manualInput.value = isoToDisplay(todayIso);
        updateFieldDisplay(activeField);
        renderCalendar();
    });

    clearBtn.addEventListener("click", () => {
        if (!activeField) return;
        activeField.input.value = "";
        manualInput.value = "";
        updateFieldDisplay(activeField);
        close(true);
    });

    manualInput.addEventListener("blur", commitManualInput);
    manualInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
            commitManualInput();
        }
    });

    document.addEventListener("mousedown", (event) => {
        if (!isOpen()) return;
        if (popover.contains(event.target) || activeField?.root.contains(event.target)) return;
        close(false);
    });

    window.addEventListener("resize", () => {
        if (isOpen()) positionPopover();
    });
    window.addEventListener("scroll", () => {
        if (isOpen()) positionPopover();
    }, { passive: true, capture: true });

    return {
        sync(input) {
            const field = fields.get(input);
            if (field) updateFieldDisplay(field);
        },
        hasOpen: isOpen,
        close,
    };
}

function initFermentationsPage(tableBody) {
    const customSelects = initCustomSelects();
    const datePickers = initDatePickers();

    const statusFilter = document.getElementById("status-filter");
    const typeFilter = document.getElementById("type-filter");
    const clearFiltersBtn = document.getElementById("clear-filters");
    const countLabel = document.getElementById("fermentations-count");
    const tableScroll = document.getElementById("table-scroll");
    const emptyState = document.getElementById("empty-state");
    const emptyTitle = document.getElementById("empty-state-title");
    const emptySubtitle = document.getElementById("empty-state-subtitle");
    const emptyAction = document.getElementById("empty-state-action");
    const emptyActionLabel = document.getElementById("empty-state-action-label");
    const pagination = document.getElementById("pagination");

    const batchDialog = document.getElementById("batch-dialog");
    const batchForm = document.getElementById("batch-form");
    const batchModalTitle = document.getElementById("batch-modal-title");
    const batchModalSubtitle = document.getElementById("batch-modal-subtitle");
    const batchSubmitBtn = document.getElementById("batch-submit-btn");
    const batchIdInput = document.getElementById("batch-id");
    const batchNameInput = document.getElementById("batch-name-input");
    const batchTypeInput = document.getElementById("batch-type-input");
    const batchTempInput = document.getElementById("batch-temp-input");
    const batchStatusInput = document.getElementById("batch-status-input");
    const batchStartInput = document.getElementById("batch-start-input");
    const batchEndInput = document.getElementById("batch-end-input");
    const batchIngredientsInput = document.getElementById("batch-ingredients-input");
    const batchNotesInput = document.getElementById("batch-notes-input");
    const notesFieldWrap = document.getElementById("notes-field-wrap");
    const batchFormError = document.getElementById("batch-form-error");

    const deleteDialog = document.getElementById("delete-dialog");
    const deleteBatchId = document.getElementById("delete-batch-id");
    const deleteBatchName = document.getElementById("delete-batch-name");

    const kebabPopover = document.getElementById("kebab-popover");
    const kebabEditBtn = document.getElementById("kebab-edit-btn");
    const kebabDeleteBtn = document.getElementById("kebab-delete-btn");
    const supportsNativePopover = typeof kebabPopover?.showPopover === "function";

    const pageSize = 10;
    let currentPage = 1;
    let activeRow = null;
    let activeTrigger = null;

    enableLightDismissFallback(batchDialog);
    enableLightDismissFallback(deleteDialog);

    batchDialog.addEventListener("cancel", (event) => {
        if (datePickers.hasOpen()) {
            event.preventDefault();
            datePickers.close(true);
        } else if (customSelects.hasOpen()) {
            event.preventDefault();
            customSelects.closeAll(true);
        }
    });

    batchDialog.addEventListener("close", () => {
        datePickers.close(false);
        customSelects.closeAll(false);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        if (datePickers.hasOpen()) {
            event.preventDefault();
            event.stopPropagation();
            datePickers.close(true);
        } else if (customSelects.hasOpen()) {
            event.preventDefault();
            event.stopPropagation();
            customSelects.closeAll(true);
        }
    }, true);

    batchNotesInput.addEventListener("input", () => autoSizeTextarea(batchNotesInput, 68));

    const allRows = Array.from(tableBody.querySelectorAll("tr[data-id]"));

    function getFilteredRows() {
        return allRows.filter((row) => {
            const matchStatus =
                statusFilter.value === "all" || row.dataset.statusFilter === statusFilter.value;
            const matchType =
                typeFilter.value === "all" || row.dataset.typeFilter === typeFilter.value;
            return matchStatus && matchType;
        });
    }

    function renderTable() {
        const totalAll = allRows.length;
        const visibleRows = getFilteredRows();
        const hasFilters = statusFilter.value !== "all" || typeFilter.value !== "all";
        clearFiltersBtn.disabled = !hasFilters;

        if (totalAll === 0 || visibleRows.length === 0) {
            tableScroll.hidden = true;
            pagination.hidden = true;
            emptyState.hidden = false;
            countLabel.textContent = "";

            if (totalAll === 0) {
                emptyTitle.textContent = "No fermentation batches yet";
                emptySubtitle.textContent =
                    "Start your journal by creating your first fermentation batch to track dates, temperature, and tasting notes.";
                emptyActionLabel.textContent = "New Batch";
                emptyAction.className = "empty-state__btn empty-state__btn--primary";
                emptyAction.querySelector(".empty-state__btn-icon").hidden = false;
                emptyAction.dataset.action = "create";
            } else {
                emptyTitle.textContent = "No batches match your filters";
                emptySubtitle.textContent =
                    "No fermentation batches matched the selected status or type. Try clearing your filters.";
                emptyActionLabel.textContent = "Clear Filters";
                emptyAction.className = "empty-state__btn empty-state__btn--secondary";
                emptyAction.querySelector(".empty-state__btn-icon").hidden = true;
                emptyAction.dataset.action = "clear";
            }
            return;
        }

        emptyState.hidden = true;
        tableScroll.hidden = false;

        const pageCount = Math.max(1, Math.ceil(visibleRows.length / pageSize));
        currentPage = Math.min(currentPage, pageCount);
        const startIdx = (currentPage - 1) * pageSize;
        const pageRows = visibleRows.slice(startIdx, startIdx + pageSize);

        allRows.forEach((row) => {
            row.hidden = true;
        });
        pageRows.forEach((row, index) => {
            row.hidden = false;
            row.cells[0].textContent = String(startIdx + index + 1);
        });

        countLabel.textContent = `Showing ${startIdx + 1}–${startIdx + pageRows.length} of ${visibleRows.length}`;
        renderPagination(pageCount);
    }

    function renderPagination(pageCount) {
        pagination.replaceChildren();
        if (pageCount <= 1) {
            pagination.hidden = true;
            return;
        }
        pagination.hidden = false;

        const addButton = (label, page, options = {}) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `pagination-btn${options.active ? " pagination-btn--active" : ""}${options.nav ? " pagination-btn--nav" : ""}`;
            btn.textContent = label;
            btn.setAttribute("aria-label", options.label || `Page ${page}`);
            if (options.active) btn.setAttribute("aria-current", "page");
            btn.disabled = Boolean(options.disabled);
            btn.addEventListener("click", () => {
                closeKebabMenu();
                currentPage = page;
                renderTable();
            });
            pagination.append(btn);
        };

        addButton("‹", Math.max(1, currentPage - 1), {
            label: "Previous page",
            disabled: currentPage === 1,
            nav: true,
        });

        for (let page = 1; page <= pageCount; page += 1) {
            addButton(String(page), page, { active: page === currentPage });
        }

        addButton("›", Math.min(pageCount, currentPage + 1), {
            label: "Next page",
            disabled: currentPage === pageCount,
            nav: true,
        });
    }

    function setValidationError(message = "") {
        batchFormError.textContent = message;
        batchFormError.hidden = message === "";
    }

    function openCreateModal() {
        batchForm.reset();
        batchIdInput.value = "";
        batchTypeInput.value = "Vegetable";
        batchStatusInput.value = "Planned";
        batchStartInput.value = "";
        batchEndInput.value = "";
        batchNotesInput.value = "";
        customSelects.sync(batchTypeInput);
        customSelects.sync(batchStatusInput);
        datePickers.sync(batchStartInput);
        datePickers.sync(batchEndInput);

        batchModalTitle.textContent = "New Batch";
        batchModalSubtitle.textContent = "Add a new fermentation batch to your journal.";
        batchSubmitBtn.name = "submit";
        batchSubmitBtn.textContent = "Save Batch";
        notesFieldWrap.hidden = false;
        setValidationError("");
        batchDialog.showModal();
        autoSizeTextarea(batchNotesInput, 68);
        batchNameInput.focus();
    }

    function openEditModal(row) {
        batchForm.reset();
        batchIdInput.value = row.dataset.id || "";
        batchNameInput.value = row.dataset.name || "";
        batchTypeInput.value = row.dataset.type || "Vegetable";
        batchTempInput.value = row.dataset.temperature || "";
        batchStatusInput.value = row.dataset.status || "Planned";
        batchStartInput.value = row.dataset.startDate || "";
        batchEndInput.value = row.dataset.endDate || "";
        batchIngredientsInput.value = row.dataset.ingredients || "";
        batchNotesInput.value = "";
        customSelects.sync(batchTypeInput);
        customSelects.sync(batchStatusInput);
        datePickers.sync(batchStartInput);
        datePickers.sync(batchEndInput);

        batchModalTitle.textContent = "Edit Batch";
        batchModalSubtitle.textContent = "Update batch details and fermentation dates.";
        batchSubmitBtn.name = "edit";
        batchSubmitBtn.textContent = "Save Changes";
        notesFieldWrap.hidden = true;
        setValidationError("");
        batchDialog.showModal();
        batchNameInput.focus();
    }

    function openDeleteModal(row) {
        deleteBatchId.value = row.dataset.id || "";
        deleteBatchName.textContent = row.dataset.name || "this batch";
        deleteDialog.showModal();
    }

    function positionKebabPopover(trigger) {
        const triggerRect = trigger.getBoundingClientRect();
        const menuWidth = kebabPopover.offsetWidth || 168;
        const menuHeight = kebabPopover.offsetHeight || 42;
        const margin = 8;
        const gap = 6;

        const spaceAbove = triggerRect.top - margin;
        const spaceBelow = window.innerHeight - triggerRect.bottom - margin;
        const placement =
            spaceAbove >= menuHeight + gap || spaceAbove >= spaceBelow ? "above" : "below";

        const top =
            placement === "above"
                ? Math.max(margin, triggerRect.top - menuHeight - gap)
                : Math.min(triggerRect.bottom + gap, window.innerHeight - menuHeight - margin);

        const left = Math.max(
            margin,
            Math.min(triggerRect.right - menuWidth, window.innerWidth - menuWidth - margin)
        );

        kebabPopover.dataset.placement = placement;
        kebabPopover.style.top = `${Math.max(margin, top)}px`;
        kebabPopover.style.left = `${left}px`;
    }

    function clearKebabState() {
        if (activeRow) activeRow.classList.remove("is-menu-open");
        if (activeTrigger) {
            activeTrigger.classList.remove("is-open");
            activeTrigger.setAttribute("aria-expanded", "false");
        }
        activeRow = null;
        activeTrigger = null;
    }

    function closeKebabMenu() {
        if (supportsNativePopover) {
            if (kebabPopover.matches(":popover-open")) {
                kebabPopover.hidePopover();
            }
        } else {
            kebabPopover.classList.remove("is-open");
        }
        clearKebabState();
    }

    function openKebabMenu(trigger, row) {
        const isSameTrigger =
            activeTrigger === trigger &&
            (supportsNativePopover
                ? kebabPopover.matches(":popover-open")
                : kebabPopover.classList.contains("is-open"));

        if (isSameTrigger) {
            closeKebabMenu();
            return;
        }

        closeKebabMenu();
        activeRow = row;
        activeTrigger = trigger;
        row.classList.add("is-menu-open");
        trigger.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");

        if (supportsNativePopover) {
            kebabPopover.showPopover();
        } else {
            kebabPopover.classList.add("is-open");
        }
        positionKebabPopover(trigger);
    }

    if (supportsNativePopover) {
        kebabPopover.addEventListener("toggle", (event) => {
            if (event.newState === "closed") {
                clearKebabState();
            }
        });
    } else {
        document.addEventListener("mousedown", (event) => {
            if (
                !kebabPopover.classList.contains("is-open") ||
                kebabPopover.contains(event.target) ||
                activeTrigger?.contains(event.target)
            ) {
                return;
            }
            closeKebabMenu();
        });
    }

    window.addEventListener("scroll", () => {
        if (activeRow) closeKebabMenu();
    }, { passive: true, capture: true });
    window.addEventListener("resize", () => {
        if (activeRow) closeKebabMenu();
    });

    tableBody.addEventListener("click", (event) => {
        const trigger = event.target.closest(".kebab-menu__trigger");
        if (!trigger) return;
        const row = trigger.closest("tr[data-id]");
        if (!row) return;
        openKebabMenu(trigger, row);
    });

    kebabEditBtn.addEventListener("click", () => {
        const target = activeRow;
        closeKebabMenu();
        if (target) openEditModal(target);
    });

    kebabDeleteBtn.addEventListener("click", () => {
        const target = activeRow;
        closeKebabMenu();
        if (target) openDeleteModal(target);
    });

    kebabPopover.addEventListener("keydown", (event) => {
        const items = [kebabEditBtn, kebabDeleteBtn];
        const idx = items.indexOf(document.activeElement);
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            items[(idx + 1) % items.length].focus();
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            items[(idx - 1 + items.length) % items.length].focus();
        }
    });

    batchForm.addEventListener("submit", (event) => {
        const name = batchNameInput.value.trim();
        const tempStr = batchTempInput.value.trim();
        const startDate = batchStartInput.value;
        const endDate = batchEndInput.value;

        if (!name) {
            event.preventDefault();
            setValidationError("Batch Name is required.");
            batchNameInput.focus();
            return;
        }

        if (tempStr !== "") {
            const num = Number(tempStr);
            if (!/^-?\d+(\.\d+)?$/.test(tempStr) || Number.isNaN(num) || num < -999.99 || num > 999.99) {
                event.preventDefault();
                setValidationError("Temperature must be a valid number between -999.99 and 999.99.");
                batchTempInput.focus();
                return;
            }
        }

        if (startDate && endDate && endDate < startDate) {
            event.preventDefault();
            setValidationError("End Date must be on or after Start Date.");
            return;
        }

        setValidationError("");
    });

    document.getElementById("open-batch-modal")?.addEventListener("click", openCreateModal);
    document.getElementById("close-batch-modal")?.addEventListener("click", () => batchDialog.close());
    document.getElementById("cancel-batch")?.addEventListener("click", () => batchDialog.close());

    document.getElementById("close-delete-modal")?.addEventListener("click", () => deleteDialog.close());
    document.getElementById("cancel-delete")?.addEventListener("click", () => deleteDialog.close());

    emptyAction.addEventListener("click", () => {
        if (emptyAction.dataset.action === "clear") {
            statusFilter.value = "all";
            typeFilter.value = "all";
            customSelects.sync(statusFilter);
            customSelects.sync(typeFilter);
            currentPage = 1;
            renderTable();
        } else {
            openCreateModal();
        }
    });

    clearFiltersBtn.addEventListener("click", () => {
        statusFilter.value = "all";
        typeFilter.value = "all";
        customSelects.sync(statusFilter);
        customSelects.sync(typeFilter);
        currentPage = 1;
        renderTable();
    });

    statusFilter.addEventListener("change", () => {
        closeKebabMenu();
        currentPage = 1;
        renderTable();
    });

    typeFilter.addEventListener("change", () => {
        closeKebabMenu();
        currentPage = 1;
        renderTable();
    });

    renderTable();
}

function initNotesPage(notesForm) {
    const textarea = document.getElementById("notes-textarea");
    const backLink = document.getElementById("notes-back-link");
    const slug = notesForm.dataset.slug || "";
    if (!textarea || !slug) return;

    let lastSavedNotes = textarea.value;
    let debounceTimer = null;
    let activeAbort = null;

    function setStatus() {}

    async function saveNotes(valueToSave) {
        if (valueToSave === lastSavedNotes) {
            setStatus("saved");
            return true;
        }

        if (activeAbort) activeAbort.abort();
        activeAbort = new AbortController();
        setStatus("saving");

        const body = new URLSearchParams();
        body.set("slug", slug);
        body.set("notes", valueToSave);
        body.set("ajax", "1");

        try {
            const response = await fetch(`notes.php?slug=${encodeURIComponent(slug)}`, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: body.toString(),
                signal: activeAbort.signal,
            });
            const payload = await response.json();
            if (!response.ok || !payload.ok) {
                throw new Error(payload.error || "Could not save notes.");
            }
            lastSavedNotes = valueToSave;
            if (textarea.value === valueToSave) {
                setStatus("saved");
            }
            return true;
        } catch (error) {
            if (error.name === "AbortError") return false;
            setStatus("error", error.message);
            return false;
        }
    }

    async function flushPendingSave() {
        if (debounceTimer) {
            window.clearTimeout(debounceTimer);
            debounceTimer = null;
        }
        if (textarea.value !== lastSavedNotes) {
            await saveNotes(textarea.value);
        }
    }

    textarea.addEventListener("input", () => {
        autoSizeTextarea(textarea, 54);
        if (debounceTimer) {
            window.clearTimeout(debounceTimer);
            debounceTimer = null;
        }
        if (textarea.value === lastSavedNotes) {
            setStatus("saved");
            return;
        }
        setStatus("");
        debounceTimer = window.setTimeout(() => {
            debounceTimer = null;
            saveNotes(textarea.value);
        }, 600);
    });

    textarea.addEventListener("blur", () => {
        flushPendingSave();
    });

    notesForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await flushPendingSave();
    });

    if (backLink) {
        backLink.addEventListener("click", async (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
                return;
            }
            event.preventDefault();
            await flushPendingSave();
            window.location.href = backLink.href;
        });
    }

    autoSizeTextarea(textarea, 54);
}

function initToast() {
    const toast = document.getElementById("notice-toast");
    const closeBtn = document.getElementById("close-toast");
    if (!toast) return;

    if (window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname);
    }

    let dismissTimer = null;
    const removeToast = () => {
        toast.closest("#toast-stack")?.remove();
    };

    const scheduleDismiss = () => {
        window.clearTimeout(dismissTimer);
        dismissTimer = window.setTimeout(removeToast, 4000);
    };

    if (closeBtn) {
        closeBtn.addEventListener("click", removeToast);
    }
    toast.addEventListener("mouseenter", () => window.clearTimeout(dismissTimer));
    toast.addEventListener("mouseleave", scheduleDismiss);
    toast.addEventListener("focusin", () => window.clearTimeout(dismissTimer));
    toast.addEventListener("focusout", scheduleDismiss);

    scheduleDismiss();
}
