// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    const datetimeElement = document.getElementById('datetime');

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
        if (datetimeElement) {
            datetimeElement.textContent = formatSystemUTC();
        }
    }

    if (datetimeElement) {
        updateDatetime();
        setInterval(updateDatetime, 1000);
    }
});