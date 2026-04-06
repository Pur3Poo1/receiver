
/**
 * Основной файл инициализации приложения
 * Содержит обработчики для кастомных селектов, управления интерфейсом
 */

document.addEventListener('DOMContentLoaded', () => {
    initCustomSelects();
    //initAxisParams();
    //initTableObservers();
});

/**
 * Инициализация кастомных выпадающих списков
 * Замена нативных select на кастомные элементы с полной стилизацией
 */
function initCustomSelects() {
    const selectWrappers = document.querySelectorAll('.custom-select-wrapper');
    
    selectWrappers.forEach((wrapper) => {
        const trigger = wrapper.querySelector('.custom-select-trigger');
        const options = wrapper.querySelectorAll('.custom-option');
        const hiddenSelect = wrapper.querySelector('.hidden-select');
        const selectedValue = wrapper.querySelector('.selected-value');
        
        // Обработчики событий для элементов селекта
        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            toggleSelect(wrapper);
        });
        
        options.forEach((option) => {
            option.addEventListener('click', () => {
                selectOption(wrapper, option);
            });
        });
        
        // Установка начального значения если есть в hidden select
        if (hiddenSelect.value) {
            const selectedOption = Array.from(options).find((opt) => opt.dataset.value === hiddenSelect.value);
            if (selectedOption) {
                selectOption(wrapper, selectedOption);
            }
        }
    });
    
    // Закрытие селектов при клике вне области
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.custom-select-wrapper')) {
            closeAllSelects();
        }
    });
}

/**
 * Переключение состояния выпадающего списка
 */
function toggleSelect(wrapper) {
    const isOpen = wrapper.classList.contains('open');
    closeAllSelects();
    
    if (!isOpen) {
        wrapper.classList.add('open');
        const trigger = wrapper.querySelector('.custom-select-trigger');
        trigger.classList.add('arrow-up');
        trigger.classList.add('focused');
    }
}

/**
 * Закрытие всех открытых выпадающих списков
 */
function closeAllSelects() {
    document.querySelectorAll('.custom-select-wrapper').forEach((wrapper) => {
        wrapper.classList.remove('open');
        const trigger = wrapper.querySelector('.custom-select-trigger');
        trigger.classList.remove('arrow-up');
        trigger.classList.remove('focused');
    });
}

/**
 * Выбор опции в выпадающем списке
 */
function selectOption(wrapper, option) {
    const hiddenSelect = wrapper.querySelector('.hidden-select');
    const selectedValue = wrapper.querySelector('.selected-value');
    const options = wrapper.querySelectorAll('.custom-option');
    const trigger = wrapper.querySelector('.custom-select-trigger');
    
    // Сброс предыдущего выбора
    options.forEach((opt) => {
        opt.classList.remove('selected');
    });
    
    // Установка нового выбора
    option.classList.add('selected');
    selectedValue.textContent = option.textContent;
    hiddenSelect.value = option.dataset.value;
    
    // Закрытие селекта
    wrapper.classList.remove('open');
    trigger.classList.remove('arrow-up');
    trigger.classList.remove('focused');
    
    // Генерация события change для скрытого select
    const changeEvent = new Event('change', { bubbles: true });
    hiddenSelect.dispatchEvent(changeEvent);
}

/**
 * Инициализация переключателей параметров осей
 * Обработка кликов по элементам параметров
 */
function initAxisParams() {
    const axisItems = document.querySelectorAll('.axis-params__item');
    
    axisItems.forEach((item) => {
        item.addEventListener('click', () => {
            axisItems.forEach((el) => {
                el.classList.remove('axis-params__item_active');
            });    
            item.classList.add('axis-params__item_active');
        });
    });
}

/**
 * Инициализация наблюдения за таблицей событий
 */
function initTableObservers() {
    checkParagraphVisibility();
    
    window.addEventListener('resize', checkParagraphVisibility);
    
    const observer = new MutationObserver(checkParagraphVisibility);
    observer.observe(document.querySelector('.flight-events tbody'), {
        childList: true,
        subtree: true
    });
}

/**
 * Проверка видимости параграфов в таблице событий
 * Скрывает дополнительные описания при недостатке места
 */
function checkParagraphVisibility() {
    const tableBlock = document.querySelector('.table-block');
    const paragraphs = document.querySelectorAll('.flight-events__name p');
    
    const tableBlockHeight = tableBlock.clientHeight;
    const tableBlockScrollHeight = tableBlock.scrollHeight;
    
    // Управление видимостью параграфов в зависимости от доступного места
    if (tableBlockScrollHeight > tableBlockHeight) {
        paragraphs.forEach((p) => {
            p.classList.add('d-none');
        });
    } else {
        paragraphs.forEach((p) => {
            p.classList.remove('d-none');
        });
    }
}
