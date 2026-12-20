// Tableaux de résultats sur petit écran :
// - chaque tableau est placé dans une boîte qui défile horizontalement, au
//   lieu de faire déborder la page ;
// - les longs tableaux (départements…) ont une recherche, et n'affichent que
//   leurs premières lignes tant qu'on ne demande pas la suite.
const LONG_TABLE = 20;
const FIRST_ROWS = 10;

const normalize = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

document.querySelectorAll('table.data-table').forEach((table, index) => {
    const box = document.createElement('div');
    box.className = 'table-box';
    if (table.style.display === 'none') {
        box.style.display = 'none';
    }
    const scroll = document.createElement('div');
    scroll.className = 'table-scroll';
    table.before(box);
    scroll.append(table);
    box.append(scroll);

    const rows = Array.from(table.tBodies[0]?.rows ?? []);
    if (rows.length <= LONG_TABLE) {
        return;
    }

    const search = document.createElement('label');
    search.className = 'table-search';
    search.innerHTML = '<svg class="size-5 shrink-0 text-neutre-400" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'
        + `<span class="sr-only">Chercher dans le tableau</span><input type="search" autocomplete="off" placeholder="Chercher dans le tableau" aria-controls="data-table-${index}">`;
    table.id ||= `data-table-${index}`;
    box.prepend(search);

    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'btn btn-secondary table-more';
    box.append(more);

    const input = search.querySelector('input');
    let expanded = false;

    // Sur ordinateur, toutes les lignes restent affichées
    const mobile = window.matchMedia('(max-width: 63.999rem)');

    const update = () => {
        const query = normalize(input.value.trim());
        const matching = rows.filter((row) => !query || normalize(row.textContent).includes(query));
        const limit = query || expanded || !mobile.matches ? Infinity : FIRST_ROWS;
        rows.forEach((row) => {
            row.hidden = true;
        });
        matching.slice(0, limit).forEach((row) => {
            row.hidden = false;
        });
        const hiddenCount = matching.length - Math.min(limit, matching.length);
        more.hidden = hiddenCount === 0;
        more.textContent = `Afficher les ${hiddenCount} autres lignes`;
    };

    more.addEventListener('click', () => {
        expanded = true;
        update();
    });
    input.addEventListener('input', update);
    mobile.addEventListener('change', update);
    // Le tri (table-sort.js) réordonne les lignes : on garde la même limite
    table.tHead?.addEventListener('click', () => requestAnimationFrame(update));
    update();
});
