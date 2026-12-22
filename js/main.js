document.addEventListener('DOMContentLoaded', function () {
    initClock();
    initVisitorCounter();
    initStartMenu();
    initWindow();
    initDialogs();
});

function initClock() {
    const datetimeElement = document.getElementById('datetime');
    if (!datetimeElement) {
        return;
    }

    function formatSystemUTC() {
        const dt = new Date();
        const day = String(dt.getUTCDate()).padStart(2, '0');
        const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
        const year = String(dt.getUTCFullYear());
        const hours = String(dt.getUTCHours()).padStart(2, '0');
        const minutes = String(dt.getUTCMinutes()).padStart(2, '0');
        const seconds = String(dt.getUTCSeconds()).padStart(2, '0');

        return `${day}/${month}/${year} ${hours}°${minutes}'${seconds}" (UTC)`;
    }

    function updateDatetime() {
        const dt = new Date();
        datetimeElement.dateTime = dt.toISOString();
        datetimeElement.textContent = formatSystemUTC();
    }

    updateDatetime();
    setInterval(updateDatetime, 1000);
}

function initVisitorCounter() {
    const el = document.getElementById('hits');
    if (!el) {
        return;
    }

    let hits = 1;
    try {
        const stored = Number(localStorage.getItem('na7aiv-hits') || '0');
        hits = Number.isFinite(stored) && stored > 0 ? stored : 0;
        if (!sessionStorage.getItem('na7aiv-hit')) {
            hits += 1;
            localStorage.setItem('na7aiv-hits', String(hits));
            sessionStorage.setItem('na7aiv-hit', '1');
        }
        if (hits < 1) {
            hits = 1;
        }
    } catch (err) {
        hits = 1;
    }

    el.textContent = String(hits).padStart(6, '0');
}

function initStartMenu() {
    const btn = document.getElementById('start-btn');
    const menu = document.getElementById('start-menu');
    if (!btn || !menu) {
        return;
    }

    function closeMenu() {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        btn.classList.remove('is-open');
    }

    function openMenu() {
        menu.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        btn.classList.add('is-open');
        const first = menu.querySelector('a, button');
        if (first) {
            first.focus();
        }
    }

    btn.addEventListener('click', function (event) {
        event.stopPropagation();
        if (menu.hidden) {
            openMenu();
        } else {
            closeMenu();
        }
    });

    document.addEventListener('click', function (event) {
        if (menu.hidden) {
            return;
        }
        if (menu.contains(event.target) || btn.contains(event.target)) {
            return;
        }
        closeMenu();
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !menu.hidden) {
            closeMenu();
            btn.focus();
        }
    });

    const shutdownBtn = document.getElementById('shutdown-btn');
    const shutdownDialog = document.getElementById('shutdown-dialog');
    if (shutdownBtn && shutdownDialog && typeof shutdownDialog.showModal === 'function') {
        shutdownBtn.addEventListener('click', function () {
            closeMenu();
            shutdownDialog.showModal();
        });
    }
}

function initWindow() {
    const win = document.getElementById('main-window');
    const taskBtn = document.getElementById('task-btn');
    const maxBtn = document.getElementById('max-btn');
    const errorDialog = document.getElementById('error-dialog');
    const desktop = document.querySelector('.desktop');
    if (!win) {
        return;
    }

    function setMaximized(on) {
        win.classList.toggle('is-maximized', on);
        if (maxBtn) {
            maxBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
            maxBtn.setAttribute('aria-label', on ? 'Restore' : 'Maximize');
            maxBtn.textContent = on ? '❐' : '□';
        }
    }

    function setMinimized(on) {
        win.classList.toggle('is-minimized', on);
        if (taskBtn) {
            taskBtn.classList.toggle('is-active', !on);
            taskBtn.setAttribute('aria-pressed', on ? 'false' : 'true');
            if (on) {
                taskBtn.focus();
            }
        }
    }

    document.querySelectorAll('[data-action]').forEach(function (el) {
        el.addEventListener('click', function () {
            const action = el.getAttribute('data-action');
            win.classList.remove('is-inactive');
            if (action === 'minimize') {
                setMinimized(true);
            } else if (action === 'maximize') {
                setMinimized(false);
                setMaximized(!win.classList.contains('is-maximized'));
            } else if (action === 'restore') {
                setMinimized(false);
            } else if (action === 'close' && errorDialog && typeof errorDialog.showModal === 'function') {
                errorDialog.showModal();
            }
        });
    });

    if (desktop) {
        desktop.addEventListener('pointerdown', function (event) {
            if (event.target.closest('#main-window, .taskbar, .start-menu, dialog')) {
                return;
            }
            win.classList.add('is-inactive');
        });
    }

    win.addEventListener('pointerdown', function () {
        win.classList.remove('is-inactive');
    });
}

function initDialogs() {
    document.querySelectorAll('[data-dialog-close]').forEach(function (el) {
        el.addEventListener('click', function () {
            const dialog = el.closest('dialog');
            if (dialog) {
                dialog.close();
            }
        });
    });

    const detailsBtn = document.getElementById('error-details-btn');
    const details = document.getElementById('error-details');
    const errorDialog = document.getElementById('error-dialog');
    if (!detailsBtn || !details || !errorDialog) {
        return;
    }

    detailsBtn.addEventListener('click', function () {
        details.hidden = !details.hidden;
        detailsBtn.textContent = details.hidden ? 'Details' : 'Hide';
    });

    errorDialog.addEventListener('close', function () {
        details.hidden = true;
        detailsBtn.textContent = 'Details';
    });
}
