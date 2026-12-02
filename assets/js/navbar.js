// Remplace les plugins JS "collapse" et "dropdown" de Bootstrap 3 (menu mobile
// et menu déroulant "Résultats détaillés"), en gardant leurs classes CSS.
const closeDropdowns = (except = null) => {
    document.querySelectorAll('.dropdown.open').forEach((dropdown) => {
        if (dropdown !== except) {
            dropdown.classList.remove('open');
            dropdown.querySelector('[data-toggle="dropdown"]')?.setAttribute('aria-expanded', 'false');
        }
    });
};

document.addEventListener('click', (event) => {
    const collapseToggle = event.target.closest('[data-toggle="collapse"]');
    if (collapseToggle) {
        const target = document.querySelector(collapseToggle.dataset.target);
        if (target) {
            const open = target.classList.toggle('in');
            collapseToggle.classList.toggle('collapsed', !open);
            collapseToggle.setAttribute('aria-expanded', String(open));
        }

        return;
    }

    const dropdownToggle = event.target.closest('[data-toggle="dropdown"]');
    const dropdown = dropdownToggle?.parentElement ?? null;
    closeDropdowns(dropdown);

    if (dropdown) {
        event.preventDefault();
        const open = dropdown.classList.toggle('open');
        dropdownToggle.setAttribute('aria-expanded', String(open));
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeDropdowns();
    }
});
