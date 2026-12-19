// Menu mobile (bouton data-toggle="collapse", classe .in) et menu déroulant
// "Résultats détaillés" (data-toggle="dropdown", classe .open).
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
            document.documentElement.classList.toggle('menu-open', open);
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

// Recherche dans le menu mobile : filtre les résultats et ouvre les thèmes
// qui en contiennent. Sans recherche, les thèmes reprennent leur état.
const normalize = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

document.querySelectorAll('[data-menu-search]').forEach((input) => {
    const menu = input.closest('.mobile-menu');
    const groups = [...menu.querySelectorAll('.mobile-menu-group')];
    const empty = menu.querySelector('[data-menu-empty]');
    groups.forEach((group) => {
        group.dataset.wasOpen = String(group.open);
    });

    input.addEventListener('input', () => {
        const query = normalize(input.value.trim());
        let matches = 0;

        groups.forEach((group) => {
            const label = normalize(group.querySelector('summary').textContent);
            let groupMatches = 0;
            group.querySelectorAll('li').forEach((item) => {
                const visible = !query || label.includes(query) || normalize(item.textContent).includes(query);
                item.hidden = !visible;
                groupMatches += visible ? 1 : 0;
            });
            group.hidden = groupMatches === 0;
            group.open = query ? groupMatches > 0 : group.dataset.wasOpen === 'true';
            matches += groupMatches;
        });

        empty.classList.toggle('hidden', matches > 0);
    });
});
