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
