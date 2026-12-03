// Tri des tableaux "table.tablesorter" au clic sur un en-tête de colonne.
// Les valeurs numériques au format français ("32 401", "12,5 %") sont triées comme des nombres.
const parseNumber = (text) => {
    const normalized = text.replace(/[\s\u00a0\u202f€%]/g, '').replace(',', '.');

    return normalized !== '' && !Number.isNaN(Number(normalized)) ? Number(normalized) : null;
};

const compare = (a, b) => {
    const numberA = parseNumber(a);
    const numberB = parseNumber(b);

    if (numberA !== null && numberB !== null) {
        return numberA - numberB;
    }

    return a.localeCompare(b, 'fr', {numeric: true});
};

const ICON_CLASSES = {
    none: 'icon icon-sort icon-unsorted',
    ascending: 'icon icon-chevron-up',
    descending: 'icon icon-chevron-down',
};

// Accroche l'icône au dernier mot de l'en-tête pour qu'elle ne parte pas seule à la ligne.
const appendIcon = (header, icon) => {
    const walker = document.createTreeWalker(header, NodeFilter.SHOW_TEXT);
    let lastText = null;
    while (walker.nextNode()) {
        if (walker.currentNode.textContent.trim() !== '') {
            lastText = walker.currentNode;
        }
    }

    const wrapper = document.createElement('span');
    wrapper.className = 'sort-nowrap';

    if (lastText) {
        const text = lastText.textContent.trimEnd();
        const index = text.search(/\S+$/);
        lastText.textContent = text.slice(0, index);
        wrapper.append(text.slice(index));
        lastText.after(wrapper);
    } else {
        header.append(wrapper);
    }

    wrapper.append('\u00a0', icon);
};

document.querySelectorAll('table.tablesorter').forEach((table) => {
    const headers = Array.from(table.querySelectorAll('thead th'));

    const setState = (header, state) => {
        header.setAttribute('aria-sort', state);
        header.querySelector('.sort-icon').className = `sort-icon ${ICON_CLASSES[state]}`;
    };

    headers.forEach((header, index) => {
        const icon = document.createElement('i');
        icon.className = 'sort-icon';
        icon.setAttribute('aria-hidden', 'true');
        appendIcon(header, icon);
        header.classList.add('sortable');
        header.tabIndex = 0;
        setState(header, 'none');

        const sort = () => {
            const ascending = header.getAttribute('aria-sort') !== 'ascending';
            headers.forEach((other) => setState(other, 'none'));
            setState(header, ascending ? 'ascending' : 'descending');

            const tbody = table.tBodies[0];
            const cellText = (row) => row.cells[index]?.textContent.trim() ?? '';
            const rows = Array.from(tbody.rows).sort((a, b) => compare(cellText(a), cellText(b)) * (ascending ? 1 : -1));
            tbody.append(...rows);
        };

        header.addEventListener('click', sort);
        header.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                sort();
            }
        });
    });
});
