// Ouvre et ferme chaque filtre de la colonne "Filtres".
document.querySelectorAll('.form-group .filter-toggler').forEach((toggler) => {
    toggler.addEventListener('click', (event) => {
        event.preventDefault();

        const group = toggler.closest('.form-group');
        const content = group.querySelector('.form-row-content');
        const hidden = getComputedStyle(content).display === 'none';
        content.style.display = hidden ? '' : 'none';

        const icon = toggler.querySelector('.icon');
        icon?.classList.toggle('icon-chevron-down', !hidden);
        icon?.classList.toggle('icon-chevron-up', hidden);
    });
});

// Sur mobile, les filtres s'ouvrent dans un panneau en bas de l'écran
// (bouton "Filtrer" de la barre fixe).
const panel = document.getElementById('filters-panel');
const opener = document.querySelector('[data-filters-open]');

if (panel && opener) {
    const setOpen = (open) => {
        panel.classList.toggle('open', open);
        opener.setAttribute('aria-expanded', String(open));
        document.documentElement.classList.toggle('overflow-hidden', open);
        if (open) {
            panel.querySelector('.filters-close')?.focus();
        } else {
            opener.focus();
        }
    };

    opener.addEventListener('click', () => setOpen(true));
    panel.querySelectorAll('[data-filters-close]').forEach((element) => {
        element.addEventListener('click', () => setOpen(false));
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && panel.classList.contains('open')) {
            setOpen(false);
        }
    });
    // Revenu sur ordinateur (rotation, fenêtre agrandie) : la page reste utilisable
    window.matchMedia('(min-width: 64rem)').addEventListener('change', (event) => {
        if (event.matches && panel.classList.contains('open')) {
            setOpen(false);
        }
    });
}
