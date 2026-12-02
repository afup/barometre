import TomSelect from 'tom-select';
import 'tom-select/dist/css/tom-select.default.min.css';

// Sur mobile, on garde le select natif, plus pratique que la liste déroulante.
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

if (!isMobile) {
    document.querySelectorAll('select.multiselect').forEach((select) => {
        new TomSelect(select, {
            plugins: ['remove_button'],
            placeholder: 'Choisir une valeur',
            hidePlaceholder: true,
            closeAfterSelect: false,
            maxOptions: null,
            render: {
                no_results: () => '<div class="no-results">Aucun résultat trouvé</div>',
            },
        });
    });
}
