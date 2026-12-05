(() => {
    const storageKey = 'eliteTheme';
    const savedTheme = localStorage.getItem(storageKey);
    const initialTheme = savedTheme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = initialTheme;

    function updateThemeControls(theme) {
        document.querySelectorAll('[data-theme-toggle]').forEach(button => {
            const darkMode = theme === 'dark';
            button.setAttribute('aria-pressed', String(darkMode));
            button.setAttribute('aria-label', darkMode ? 'Switch to light mode' : 'Switch to dark mode');
            button.setAttribute('title', darkMode ? 'Switch to light mode' : 'Switch to dark mode');
            const icon = button.querySelector('[data-lucide]');
            if (icon) icon.setAttribute('data-lucide', darkMode ? 'sun' : 'moon');
        });
        if (window.lucide) window.lucide.createIcons();
    }

    document.addEventListener('DOMContentLoaded', () => {
        updateThemeControls(document.documentElement.dataset.theme);
        document.querySelectorAll('[data-theme-toggle]').forEach(button => {
            button.addEventListener('click', () => {
                const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
                document.documentElement.dataset.theme = nextTheme;
                localStorage.setItem(storageKey, nextTheme);
                updateThemeControls(nextTheme);
            });
        });
    });
})();
