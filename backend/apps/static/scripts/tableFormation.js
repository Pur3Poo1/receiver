//Формирование таблички событий
let tbody = document.querySelector('.flight-events').tBodies[0];
for(let i = 0;  i < eventName.length ;i++){
    let row = document.createElement('tr');
    
    let col = document.createElement('td');
    col.classList.add('flight-events__name');
    let fullName = document.createElement('p');
    col.appendChild(fullName);
    let shortName = document.createElement('span');
    col.appendChild(shortName);
    //Парсинг eventName на две части
    let ind = eventName[i].indexOf('(');
    if (ind == -1){
        fullName.textContent = eventName[i];
        shortName.textContent = '(' + eventCode[i] + ')'
    }else{
        fullName.textContent = eventName[i].substring(0, ind).trim();
        shortName.textContent = eventName[i].substring(ind, eventName[i].length).trim();        
    };
    
    row.appendChild(col);
    
    col = document.createElement('td');
    col.classList.add('flight-events__real-time');
    col.classList.add('flight-events__real-time_empty');
    let realTime = document.createElement('span');
    realTime.setAttribute('id', 'event-time-' + seansEventIndexes[i]);
    col.appendChild(realTime);
    row.appendChild(col);
    
    col = document.createElement('td');
    col.classList.add('flight-events__estimated-time');
    col.textContent = eventTime[i];
    row.appendChild(col);
    
    tbody.appendChild(row);
};
delete tbody;

//Заполнение таблицы с одноразовыми ивентами
function fillEventTable(){
    var cells = document
};

//Проверка в пришедших данных метки о полетном событии
function checkLaunchEvents(data){
    for (let i = 0; i < seansEventIndexes.length; i++){
        let id = seansEventIndexes[i];
        if (data.hasOwnProperty(id)) {
            document.querySelector('.flight-events').querySelectorAll('tr').forEach(tr =>{ tr.classList.remove('flight-event__active')})
            cell = document.getElementById('event-time-' + seansEventIndexes[i]);
            cell.parentElement.classList.remove('flight-events__real-time_empty');
            cell.parentElement.parentElement.classList.add('flight-event__active')
            if (id === seansEventIndexes[0]) {
                
                cell.textContent = '0.000';
                
                stopLaunchTimer();
                launchTime = parseFloat(0).toFixed(1);
                launchStarted = true;

                if (!gotSkippedMessage) {
                    clearData();
                };
                
                startLaunchTimer();

                //Отправка инф-ции о начале пуска на бэк
                let xhr = new XMLHttpRequest();
                xhr.open("GET", "/start_launch/", true); // true означает асинхронный запрос
                xhr.onreadystatechange = function() {
                    if (xhr.readyState === 4 && xhr.status === 200) {
                    console.log('%c Launch started', 'color: #ff0000');
                    };
                };
                xhr.send();
                console.log ('Ивент успешно отработал, индекс: ', id);
                
            }
            else {
                
                value = parseInt(data[id][data[id].length-1])  
                //console.log('value: ',value);
                //console.log('Проверка на отсутствие в значении "999": ', check)
                
                //Проверка на ошибку оператора (если пришло "999" в значении, значит, нужно очистить ячейку)
                if (!isNaN(value) && !(value === 999)){
                    cell.textContent = parseFloat(data[id][data[id].length-1]).toFixed(3);
                    launchTime = parseFloat(data[id][data[id].length-1]);
                    
                    //Запись в массив отработавших полетных событий
                    workedLaunchEvents[id] = parseFloat(data[id][data[id].length-1]);
                }
                else {
                    cell.style.backgroundColor = "rgb(255,255,255)";
                    cell.textContent = '';
                    cell.parentElement.classList.add('flight-events__real-time_empty');
                    console.log('Ошибка в данных, пришло значение "999" от оператора')
                }
            }
            
        };
    };
}

function clearFormular(){
    for (let i = 0; i < eventName.length; i++){
        let index = seansEventIndexes[i];
        cell = document.getElementById('event-time-' + index);
        cell.parentElement.classList.add('flight-events__real-time_empty');
        cell.textContent = '';
    };
};

document.addEventListener('DOMContentLoaded', () => {
    //initCustomSelects();
    //initAxisParams(); CHART.JS----------------------------------------------------------------------------------
    initTableObservers();
});

/*
 * Инициализация переключателей параметров осей
 * Обработка кликов по элементам параметров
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

/*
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
