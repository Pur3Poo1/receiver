//Данные для вывода в файл логов
//Здесь хранятся ВСЕ логи консолич
var logData = ''

//Перенаправление метода console.log для дублирования в отдельную переменную
const originalConsoleLog = console.log
console.log = function(...args){
    logData += args.join(' ') + '\n';
    originalConsoleLog.apply(console, args);
}

document.addEventListener('DOMContentLoaded', function(){
console.log('fillingSeansTable started');
}, false);

console.log('seansParamIndexes: ', seansParamIndexes)
console.log('headerSeans: ',headerSeans);                      //шапка файла txt
console.log('seansObjectShortName: ',  seansObjectShortName);  //Короткое имя параметра (объекта)
console.log('objectA0: ', objectA0);                           //Нижняя граница параметра (объекта)
console.log('objectA1: ', objectA1);                           //Верхняя граница параметра (объекта)
console.log('objectColour: ', objectColour);                   //Цвет параметра (объекта) на графике
console.log('seansObjectName: ', seansObjectName);             //Полные имена параметров 
                                                               //(в 10-чной системе
console.log('objectMeasureUnit: ', objectMeasureUnit);         //Единица измерения параметра (объекта)
console.log('eventCode: ', eventCode);                         //Код ивента
console.log('eventTime: ', eventTime);                         //Время ивента
console.log('eventNumbers', eventNumbers);                     //Я так и не понял что это за числа, но 
                                                               //они есть в seans.txt
console.log('eventName: ', eventName);                         //Имя ивента
console.log('seansEventIndexes: ', seansEventIndexes)          //Индексы ивентов формуляра
console.log('MEDIA_URL: ', MEDIA_URL)

//Инициализация размеров холстов графиков
let graphContainers = document.querySelectorAll('.graphics__item');
let canvases = document.querySelectorAll('.chart-canvas');


graphContainers.forEach((cont, ind) => {
    canvases[ind].width = cont.offsetWidth;
    canvases[ind].height = cont.offsetHeight
});

var ctxSmallGraph = document.getElementById('canvas_small_graph').getContext("2d"); //ввод переменной "линия" 2д формата
var ctxBigGraph = document.getElementById('canvas_big_graph').getContext("2d"); //ввод переменной "линия" 2д формата


//Отступы 1 и 2 канваса, ширина рабочей зоны канваса, высота рабочей зоны канваса
var XMarginctxSmallGraph = canvases[1].width * 0.05; // Отступ по Х 1-го канваса
var YMarginctxSmallGraph = canvases[1].height * 0.06; // Отступ по Y 1-го канваса
var TextYMarginRight = canvases[0].width * 0.005; //Отступ значений оси у 
var XMarginctxBigGraph = canvases[0].width * 0.05; // Отступ по Х 2-го канваса
var YMarginctxBigGraph = canvases[0].height * 0.06; // Отступ по Y 2-го канваса


var ctxSmallGraphWidth = canvases[1].width - 1*XMarginctxSmallGraph; // Ширина рабочей зоны для 1-го канваса
var ctxSmallGraphHeight = canvases[1].height - 2*YMarginctxSmallGraph; // Высота рабочей зоны для 1-го канваса

var ctxBigGraphWidth = canvases[0].width - 1*XMarginctxBigGraph; // Ширина рабочей зоны для 2-го канваса
var ctxBigGraphHeight = canvases[0].height - 2*YMarginctxBigGraph; // Высота рабочей зоны для 2-го канваса

//Цвет сетки графиков
let gridColor = getComputedStyle(document.documentElement).getPropertyValue('--color-graph-grid').trim();


var launchStarted = false; // Флаг начала отрисовки верхнего графика (отрисовка начинается только после прихода события "Контакт подъема")


//Все полученные сообщения
var messagesReceived = '';


//Создание нашего пустого списка для нижнего графика
var DataForDraw1 = {};
DataForDraw1[0] = [];

//Флаг переключения на второй алгоритм отрисовки (при больших ошибках в приходящем времени)
var drawWith2ndAlgFlag = false;
//Максимальное отличие между последовательными метками времени в последнем пришедшем сообщении
var maxDiffTimeLastMessage;

//Массив значений времени для отрисовки на нижнем графике
var smallGraphTime = [0, 1, 2, 3, 4, 5];

//Объявление интервала в общей программе
var launchTimerID

//Полетное время для второго алгоритма отрисовки
var launchTime = parseFloat(0).toFixed(1);

//Создание пустого списка для верхнего графика
var DataForDraw2 = {};
// Объект для хранения отработавших полетных событий
// КРОМЕ КП!!
var workedLaunchEvents = {};

//DataForDraw2[0] = [];
//var Last700Value = {};
var container__box = document.getElementById("parameters-value")

//Счетчик количества сообщений (если 1 => файл статический)
var recivedDicCount = 0;

//Получено ли было сообщение с данными при подключении после КП
var gotSkippedMessage = false;



//Формирование ключей списка исходя из данных сеанса
for(let i = 0;i < seansParamIndexes.length; i++){
    const key = seansParamIndexes[i];
    DataForDraw1[key] = [];
    DataForDraw2[key] = {};
    DataForDraw2[key]["time"] = [];
    DataForDraw2[key]["Value"] = [];
};
//Конец формирования ключей списка исходя из данных сеанса

//Создание певоначальных псевдозначений в DataForDraw1 (для правильного отображения данных при перезагрузке страницы во время пуска)
for(let i = 0;i < seansParamIndexes.length; i++){
    const key = seansParamIndexes[i];
    DataForDraw1[key]
    DataForDraw2[key] = {};
    DataForDraw2[key]["Time"] = [];
    DataForDraw2[key]["Value"] = [];
}; 

//Рисование картинки на канвасе
function drawCenteredImage(ctx, img, canvasWidth, canvasHeight) {
    //Коэф изменения размера картинки
    let ratio = 0.75
    let imgRatio = img.width / img.height;
    let canvasRatio = canvasWidth / canvasHeight;
    
    let newWidth, newHeight;
    
    if (imgRatio > canvasRatio) {
        newWidth = canvasWidth * ratio;
        newHeight = canvasWidth / imgRatio * ratio;
    } else {
        newHeight = canvasHeight * ratio;
        newWidth = canvasHeight * imgRatio * ratio;
    }
    
    let x = (canvasWidth - newWidth) / 2;
    let y = (canvasHeight - newHeight) / 2;
    
    ctx.drawImage(img, x, y, newWidth, newHeight);
}


//Функция отрисовки фонов обоих канвасов
function drawCanvasBackground(){
    const image = new Image();
    image.src = '/static/img/background_canvas_logo.png';
    image.onload = function(){
        drawCenteredImage(ctxSmallGraph, image, ctxSmallGraphWidth, ctxSmallGraphHeight);
        drawCenteredImage(ctxBigGraph, image, ctxBigGraphWidth, ctxBigGraphHeight);
    };
    ctxSmallGraph.textAlign = "center"
    ctxSmallGraph.font = 'bold 40px Arial,sans-serif';
    ctxBigGraph.textAlign = "center"
    ctxBigGraph.font = 'bold 40px Arial,sans-serif';
    
    textStringSmallGraph = "Ожидание данных...";
    textStringBigGraph = "Ожидание контакта подъема...";
    
    ctxSmallGraph.fillText(textStringSmallGraph,(ctxSmallGraph.width/2),(ctxSmallGraph.height - image.height - 100));  
    ctxBigGraph.fillText(textStringBigGraph,(ctxBigGraph.width/2),(ctxBigGraph.height - image.height - 20));
};

drawCanvasBackground();

//Функция обновления времени на форме
function updateTime(){
    const now = new Date();
    const hours = now.getHours().toString().padStart(2,'0');
    const minutes  = now.getMinutes().toString().padStart(2,'0');
    const seconds = now.getSeconds().toString().padStart(2,'0');
    var timeString = `${hours}:${minutes}:${seconds}`;
    const timeLabel = document.getElementById('time');
    timeLabel.textContent = timeString;
   
    const alltime_seans = headerSeans[2]; //.split(' ',2);
    arr = alltime_seans.split('.');
    const hours_seans = Number(arr[0]);
    const minutes_seans = Number(arr[1]);
    const seconds_seans = Number(arr[2]);
    
    all_seconds_to_start = Number(hours_seans*60*60 + minutes_seans*60 + seconds_seans - hours*60*60 - minutes*60 - seconds);
    if (all_seconds_to_start<0) {
        all_seconds_to_start = (hours_seans + 24)*60*60 + minutes_seans*60 + seconds_seans - hours*60*60 - minutes*60 - seconds;
    }
    
    HoursToPusk = Math.floor(all_seconds_to_start/3600);
    MinutesToPusk = Math.floor((all_seconds_to_start - HoursToPusk*60*60)/60);
    SecondsToPusk = all_seconds_to_start - HoursToPusk*60*60 - MinutesToPusk*60;
    let timeString2 = `${HoursToPusk.toString().padStart(2,'0')}:${MinutesToPusk.toString().padStart(2,'0')}:${SecondsToPusk.toString().padStart(2,'0')}`;
    
    let timeLabel2 = document.getElementById('time_to_pusk');
    timeLabel2.textContent = timeString2;
};
updateTime();


//Функция которая запоминает нажатую кнопку в радиогруппе и индекс параметра и порядковый номер value и index
function getSelectedRadioValueAndIndex(){
    let list = document.querySelector('.axis-params__list').childNodes;
    let answer = null;
    list.forEach((button, index) => {
        if (button.classList.contains('axis-params__item_active')){
            answer = {value: button.value, index: index};
        };
    });
    return answer;
};


//Очистка радиогруппы
let axisParamList = document.querySelector('.axis-params__list');
while (axisParamList.firstChild){
    axisParamList.firstChild.remove();
};

//Формирование радиогруппы по колличеству елементов из файла сеанса
for (let i = 0;  i < seansObjectName.length ; i++){            
            let container = document.createElement('div');
            container.classList.add('axis-params__item');
            container.value = seansParamIndexes[i];
            //Присваивание цвета псевдоэлементу
            let hexColor = Number(objectColour[i]).toString(16).toUpperCase();
            while (hexColor.length < 6){
                    hexColor = '0' + hexColor;
            };
            hexColor = '#' + hexColor;
            // Перевод цвета в ргб формат
            let r = (objectColour[i] >> 16) & 0xFF;
            let g = (objectColour[i] >> 8) & 0xFF;
            let b = objectColour[i] & 0xFF;
            container.style.setProperty('--dynamic-bg-color', hexColor);
            container.style.setProperty('--dynamic-bg-color-rgba', `rgba(${r},${g},${b},0.1)`);
            
            let button = document.createElement('p');
            button.classList.add('axis-params__name');
            seansObjectName[i] = seansObjectName[i].toLowerCase();
            seansObjectName[i] = seansObjectName[i][0].toUpperCase() + seansObjectName[i].substring(1, seansObjectName[i].length);
            button.textContent = seansObjectName[i];
            
            container.appendChild(button);
                        
            axisParamList.appendChild(container);
};
delete axisParamList;
//Конец формирования радиогруппы


//Обработка клика по радиокнопке
let containers = document.querySelectorAll('.axis-params__item');
containers.forEach((container) => {
    container.addEventListener('click', function() {
        containers.forEach(el => {
            el.classList.remove('axis-params__item_active');
        });
        this.classList.add('axis-params__item_active');
        
        //Отрисовка графика в случае наличия параметров
        if (DataForDraw1[this.value].length){
            showGraph(this.value);
        };
    });
})

containers[0].classList.add('axis-params__item_active');
delete containers;


//Формирование шапки страницы: Имя РН, ПУ,
let header = document.querySelector('.launch-specs__config');
header.textContent = headerSeans[0] + ", " + headerSeans[3];
header = document.querySelector('.launch-specs__start');
header.textContent = headerSeans[1] + " " + headerSeans[2];
delete header;
//Конец формирования шапки страницы: Имя РН, ПУ

         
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


//Функция заполнения списка приходящими данными для нижнего графика
function fillEmptyObject1(emptyObj, dataObj){
    var havingkeys = []; //Вводим массив в который мы запишем ключи которые записываются из даты
    for (var key in dataObj){
        if (key in emptyObj){
            emptyObj[key].push(...dataObj[key]);
        };	
    };
    console.log("emptyObj: ",emptyObj);
    
     for(var key in emptyObj){
         if (emptyObj[0].length > emptyObj[key].length){
             const lastValue = emptyObj[key].slice(-1)[0];
             const missingValues = Array(emptyObj[0].length - emptyObj[key].length).fill(lastValue);
             emptyObj[key].push(...missingValues);
         };
     };
     
     if (typeof  emptyObj[0].slice(-1)[0]!== 'undefined') {
        var timeString2 = `${(emptyObj[0].slice(-1)[0]).toFixed(1)}`;
    }
     document.getElementById('launch-time').textContent = timeString2;
    
};

//Заполнение объектом
function FillDataForDraw(ObjectToFill, dataObj){
     for (var key in dataObj){
        for (var keys in ObjectToFill){
            if(key == 0){
                 ObjectToFill[keys]["Time"].push(...dataObj[key]);
             } else {
                if(key == keys){
                    ObjectToFill[keys]["Value"].push(...dataObj[key]);
                };
            };
        };
     };
    //console.log('DataForDraw2: ', Object(ObjectToFill));
};
//15.09.23 заполнение объектом

//Функция заполнения списка приходящими данными для верхнего графика
function fillEmptyObject2(emptyObj, dataObj){
    var havingkeys = []; //Вводим массив в который мы запишем ключи которые записываются мз даты
      for(var key in dataObj){
          if(key in emptyObj){
          if(key!= 0){
              //emptyObj[key]["time"].push(...dataObj[0]);
              for(i = 0; i< dataObj[key].length; i++ ){
                  emptyObj[key]["time"].push(dataObj[0][i]);
                  if (typeof dataObj[key]!=='undefined' && typeof dataObj[key][i] !== 'undefined'){
                      emptyObj[key]["Value"].push(dataObj[key][i]);
                  } else{
                      emptyObj[key]["Value"].push(-111111);
                  }
              }
          }
      }
      }

};


//Функция записи пропущенных клиентом данных
function recordSkippedData(emptyObj, dataObj){
    console.log('emptyObj before recording skipped message: ', emptyObj)
    
    if (seansEventIndexes[0] in dataObj){
        var startLaunchIndex = dataObj[seansEventIndexes[0]].findIndex(value => value !== null)
    };
    
    if (startLaunchIndex){
        console.log('emptyObj:', emptyObj);
        for (let key of Object.keys(emptyObj)){
            dataObj[key].splice(0, startLaunchIndex);
        };
    }
    
    //Присоединение пропущенных значений в начало
    for (var key in dataObj){
        if (key in emptyObj){
            //console.log('key: ', key)
            //if (Number(key) === 0){
            //if (Number(key) == 0){
            //    emptyObj[key].splice(0,1)
            //};
            emptyObj[key] = dataObj[key].concat(emptyObj[key]);
            //}else{
                //emptyObj[key].unshift(...dataObj[key]); 
            //};
        };	
    };
    console.log('emptyObj after recording skipped message: ', emptyObj)
    console.log('%c Skipped data recorded','color: #ff0000');
};


function drawerYCoordsBigGraph(ctx,Graph,XMargin,YMargin,A0,A1){
    ctx.clearRect(0,0,Graph.width,Graph.height);
        
    let SelectedValueAndIndex = getSelectedRadioValueAndIndex();
    let color = objectColour[SelectedValueAndIndex.index];// Получение цвета выбранного индекса
    // Перевод цвета в ргб формат
    let r = (color >> 16) & 0xFF;
    let g = (color >> 8) & 0xFF;
    let b = color & 0xFF;
        
    //Начало оформления оси координат
    ctx.beginPath();
    ctx.strokeStyle = gridColor;
    ctx.font = `bold ${YMargin*0.75}px RobotoMono,sans-serif`;
    ctx.fillStyle = `rgb(${r},${g},${b})`;

    
    CanvasHeight = Graph.height - 2*YMargin;
    CanvasWidth = Graph.width - 1*XMargin;
    //Рисование первой оси Y 
    ctx.textAlign = "right"
    for (let i = 0; i <= 5; i++) {
        ctx.fillText((A1 - i*(A1-A0)/5).toFixed(1), XMargin*0.75, i*(CanvasHeight)/5 + YMargin);
        ctx.strokeStyle = gridColor;
        ctx.setLineDash([6, 6])
        ctx.moveTo(XMargin, i*(CanvasHeight)/5 + YMargin);
        ctx.lineTo(Graph.width - 0*XMargin, i*CanvasHeight/5 + YMargin);
        if ((A1 - i*(A1-A0)/10).toFixed(1) == 0){
            var nullcount = 1; 
        };
    };
    ctx.textAlign = "center"
};

function drawerXCoordsBigGraph(ctx,Graph,XMargin,YMargin,data){
    ctx.fillStyle = "black";
    CanvasHeight = Graph.height - 2*YMargin;
    CanvasWidth = Graph.width - 1*XMargin;
    ctx.textAlign = "center"
    let step = (data[0].slice(-3)[0] - 0)/5;
    for (let i = 0; i<6; i++){
        if (i == 0){   
            ctx.textAlign = 'right';
        }else if (i == 5){   
            ctx.textAlign = 'left';
        }else{
            ctx.textAlign = 'center';
        };
        ctx.fillText((data[0].slice(-3)[0] - i*step).toFixed(0) + ' с', (5-i)*(CanvasWidth)/5 + XMargin,Graph.height - YMargin/4);
        ctx.strokeStyle = gridColor;
        ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin, CanvasHeight + YMargin);
        ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin);
    };  
    ctx.stroke();
    ctx.closePath();
};

//Функция отрисовки графика ctxBigGraph
function drawGraph2(data, height, width, A0, A1){
    if (launchStarted) {
        //Рисуем координатную сетку
        drawerYCoordsBigGraph(ctxBigGraph,canvases[0],XMarginctxBigGraph,YMarginctxBigGraph,A0,A1);
        drawerXCoordsBigGraph(ctxBigGraph,canvases[0],XMarginctxBigGraph,YMarginctxBigGraph,data)
        
        let SelectedValueAndIndex = getSelectedRadioValueAndIndex()
        let key = SelectedValueAndIndex.value; // Выбранный индекс для отрисовки
        // Отрисовка точек  
        let lastx
        let lasty
        let stepX = width/data[0].length;
        let j = 0;
        for (let keys in data){
            if (keys != 0){
                let color = objectColour[j];
                let r = (color >> 16) & 0xFF;
                let g = (color >> 8) & 0xFF;
                let b = color & 0xFF;
                let anotherA0 = objectA0[j];
                let anotherA1 = objectA1[j];
                let stepY = (anotherA1 - anotherA0)/(height);
                ctxBigGraph.fillStyle = `rgb(${r},${g},${b})`;
                counter = 0;
                for(let i = 0; i< data[key].length ; i++){
                    if (data[keys][i] !== null){
                    counter++;
                    x = stepX * counter +XMarginctxBigGraph; //перевод в относительные координаты
                    y = Math.floor(height - (data[keys][i] - anotherA0)/stepY) +YMarginctxBigGraph; // перевод в относительные координаты
                    if (x!=lastx || y!=lasty){
                        //Раскомент чтобы убрать вылезающие точки
                        if (y>=YMarginctxBigGraph & y<=height+YMarginctxBigGraph & x>=XMarginctxBigGraph & x<=width+XMarginctxBigGraph ){ 
                            ctxBigGraph.fillRect(x, y, 2, 2);
                        };
                    };
                    lastx = x;
                    lasty = y;
                    };
                };
                j++;
            };
        };
    };
};

//Проверка валидности приходящего времени
function checkInvalidTime(data){
    //console.log('typeof maxDiffTimeLastMessage: ', typeof maxDifference);
    if (typeof maxDiffTimeLastMessage === 'undefined'){
        let maxDifference = 0
        for (i = 1; i < data[0].length; i++){
            difference = Math.abs(parseFloat(data[0][i])-parseFloat(data[0][i-1]));
            if (difference>maxDifference){
                maxDifference = difference;
                //console.log('difference = ', difference);
            };
        maxDiffTimeLastMessage = maxDifference;
        //console.log('maxDiffTimeLastMessage = ', maxDiffTimeLastMessage);
        };
    }else{
        if (parseInt(recivedDicCount) > 1){
            let maxDifference = 0
            for (i = 1; i < data[0].length; i++){
                difference = Math.abs(parseFloat(data[0][i])-parseFloat(data[0][i-1]));
                if (difference>maxDifference){
                    maxDifference = difference;
                };
            };
            if (Math.abs(parseFloat(maxDiffTimeLastMessage) - parseFloat(maxDifference)) > 1000){
                drawWith2ndAlgFlag = true;
                console.log('Переключение на второй алгоритм отрисовки:\nmaxDiffTimeLastMessage - maxDifference = ', Math.abs(parseFloat(maxDiffTimeLastMessage) - parseFloat(maxDifference)));
                
            maxDiffTimeLastMessage = maxDifference;
            };
        };
    };
};
// Функция отрисовки оси Oy и горизональной части сетки маленького графика
function drawerYCoordsSmallGraph(ctx,Graph,XMargin,YMargin,A0,A1){
    
    ctx.clearRect(0,0,Graph.width,Graph.height); // чистим "канвас" 
    
    // Рисование оси Oy и Ox
    
    ctx.fillStyle = "black"; // !!Установка цвета заливки!!
      
    ctx.strokeStyle = gridColor; // !!Установка цвета контура линии!!
    ctx.setLineDash([6, 6])
    ctx.beginPath();
    ctx.moveTo(XMargin,YMargin);
    ctx.lineTo(XMargin,Graph.height - YMargin);
    ctx.lineTo(Graph.width - 0*XMargin, Graph.height - YMargin);
    ctx.stroke();
    
    let SelectedValueAndIndex = getSelectedRadioValueAndIndex(); 
    let color = objectColour[SelectedValueAndIndex.index];//Получение цвета к выбранному индексу
    
    //Перевод цвета в формат ргб для меток значений Y
    let r = (color >> 16) & 0xFF;
    let g = (color >> 8) & 0xFF;
    let b = color & 0xFF;
    
    ctx.beginPath();
    ctx.strokeStyle = gridColor;
    ctx.font = `bold ${YMargin*0.75}px RobotoMono,sans-serif`;
    ctx.fillStyle = `rgb(${r},${g},${b})`;

    
    ctx.textAlign = "right"
    let notchesAmount = 6
    CanvasHeight = Graph.height - 2*YMargin;
    CanvasWidth = Graph.width - 1*XMargin;
    
    if (A0>=0 & A1>0){ 
        for (let i = 0; i < notchesAmount; i++) {
            ctx.fillText((A1 - i*(A1-A0)/notchesAmount).toFixed(3), XMargin * 0.75, i*CanvasHeight/notchesAmount + YMargin);
            ctx.moveTo(XMargin, i*CanvasHeight/notchesAmount + YMargin);
            ctx.lineTo(Graph.width + 0*XMargin, i*CanvasHeight/notchesAmount + YMargin);
            if ((A1 - i*(A1-A0)/notchesAmount).toFixed(3) == 0){
                var nullcount = 1; 
            };
        };
    };
    
    ctx.textAlign = "center"
    
    // Если минимальное значение отрицательное а наибольшее положительное
    if (A0<0 & A1>0){
        massive=[];
        ctx.textAlign = "center"
        for (let i = 0; i < notchesAmount; i++){
            znach = 0 - i*(A1-A0)/notchesAmount;
            if (znach>A0 & znach<0){
                massive[i]=znach;
            };
        };
        dlina = massive.length;
        for (let i=0; i<= notchesAmount; i++){
            znach=0+i*(A1-A0)/notchesAmount;
            if (znach<A1){
                massive[dlina+i]=znach;
            };
            CDED = (A1-A0)/100;
        };
        ctx.textAlign = "right"
        for (i=0;i<massive.length;i++){
            if (CanvasHeight*(((A1-massive[i])/CDED)/100 - CanvasHeight*((A1-A1)/CDED)/100) > YMargin){
                ctx.fillText((massive[i]).toFixed(1), XMargin*0.75, CanvasHeight*((A1-massive[i])/CDED)/100 + YMargin);
                ctx.strokeStyle = gridColor;
                ctx.setLineDash([6, 6])
                ctx.moveTo(XMargin, CanvasHeight*((A1-massive[i])/CDED)/100 + YMargin);
                ctx.lineTo(Graph.width - 0*XMargin, CanvasHeight*((A1-massive[i])/CDED)/100 + YMargin);
            };
        };
        
        ctx.fillText((A1).toFixed(1), XMargin*0.75,15 );
        ctx.fillText((A0).toFixed(1), XMargin*0.75,Graph.height - 8 );
        ctx.moveTo(XMargin, YMargin);
        ctx.lineTo(Graph.width - 0*XMargin, YMargin);
        ctx.textAlign = "center"
    };
}

// Функция отрисовки оси Оx и вертикальной части сетки маленького графика
function drawerXCoordsSmallGraph(ctx,Graph,XMargin,YMargin,data){
    
    ctx.fillStyle = "black";
    CanvasHeight = Graph.height - 2*YMargin;
    CanvasWidth = Graph.width - 1*XMargin;
    ctx.textAlign = "center";
    
    // После Контакта Подъема
    if (launchStarted){
        let startIndex = findStartIndexBinary(data[0], delta = 20);
        let step = (data[0].slice(-3)[0] - data[0][startIndex])/5;
        
        for (let i = 0; i < 6; i++){
            // Выравнивание для значений времени на оси Ox
            // Если первое
            if (i == 0){   
                ctx.textAlign = 'right';
            // Если последнее
            }else if (i == 5){   
                ctx.textAlign = 'left';
            // Во всех остальных случаях
            }else{
                ctx.textAlign = 'center';
            };
            
            ctx.fillText((data[0].slice(-3)[0] - i*step).toFixed(0) + ' с', (5-i)*(CanvasWidth)/5 + XMargin, CanvasHeight + 2*YMargin);
            
            ctx.strokeStyle = gridColor;
            ctx.setLineDash([6, 6]);
            ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin,CanvasHeight + YMargin);
            ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin);
        };
        
    // До Контакта Подъема отрисовываем график без шкалы времени, вместо неё фраза: "Ожидание контакта подъема"     
    }else{
        ctx.strokeStyle = gridColor;
        ctx.setLineDash([6, 6])
        ctx.textAlign = 'right';
        ctx.fillText('Ожидание контакта подъема...', CanvasWidth + XMargin, CanvasHeight + 2*YMargin);
        ctx.textAlign = 'center';
        for (let i = 0; i<5; i++){
            ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin,CanvasHeight + YMargin);
            ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin);


        };
        ctx.textAlign = 'center';
    };
    
    ctx.stroke();
    ctx.closePath();
}

// Функция нахождения стартового индекса для отрисовки ТМИ последних пришедших 20-ти секунд маленького графика (метод бинарного поиска)
// На вход получает массив значений и нужный диапазон
// На выходе возвращает стартовый индекс для последующей отрисовки
function findStartIndexBinary(times, delta = 20){
    if (times.length === 0) return 0;
    
    const last = times[times.length - 2];
    const target = last - delta;
    
    let left = 0;
    let right = times.length - 1;
    let bestIndex = -1;
    
    while (left <= right) {
        const mid = Math.floor((left + right) / 2);
        const value = times[mid];
        
        if(value <= target){
            bestIndex = mid;
            left = mid + 1;
        }else{
            right = mid - 1;
        }
    }
    
    return bestIndex === -1 ? 0 : bestIndex;
}

// Функция отрисовки маленького графика основной алгоритм
function drawSmallGraphMainAlgorithm(data,height,width,A0,A1){
    
    // Отрисовка оси Oy и горизональной части сетки маленького графика
    drawerYCoordsSmallGraph(ctxSmallGraph,canvases[1],XMarginctxSmallGraph,YMarginctxSmallGraph,A0,A1);  
    
    // Отрисовка оси Оx и вертикальной части сетки маленького графика
    drawerXCoordsSmallGraph(ctxSmallGraph,canvases[1],XMarginctxSmallGraph,YMarginctxSmallGraph,data);
    
    // Вычисляем стартовый индекс начала отрисовки с помощью функции бинарного поиска
    let startIndex = findStartIndexBinary(data[0], delta = 20);
    // Вычисление вспомогательного коэффициента для расчета координаты X                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     
    let stepX = width/(data[0].length - startIndex);
    
    // Начало отрисовки точек на графике
    let j = 0;
    for (let keys in data){
        if (keys != 0){
            let r = (objectColour[j] >> 16) & 0xFF;
            let g = (objectColour[j] >> 8) & 0xFF;
            let b = objectColour[j] & 0xFF;
            let anotherA0 = objectA0[j];
            let anotherA1 = objectA1[j];
            let stepY = (anotherA1 - anotherA0)/(height);
            ctxSmallGraph.fillStyle = `rgb(${r},${g},${b})`;
            counter = 0;
            for(let i = startIndex; i< data[keys].length; i++){
                if (data[keys][i] !== null){
                    counter++;
                    x = XMarginctxSmallGraph + counter * stepX;// Подумать над вычислением относительной координаты X
                    y = Math.floor(height - (data[keys][i] - anotherA0)/stepY); // перевод в относительные координаты
                    if (y >= YMarginctxSmallGraph & y <= height & x>=XMarginctxSmallGraph & x<=width + 2*XMarginctxSmallGraph){ 
                        ctxSmallGraph.fillRect(x,y + YMarginctxSmallGraph,2, 2);
                    };
                };
            };
            j++;
        };
    };
}


/*
function DrawerXCoordsSmallGraph2andAlg(ctx,Graph,XMargin,YMargin,data,otstup){
    //Рисование оси X со временем
    CanvasHeight = Graph.height - 2*YMargin;
    CanvasWidth = Graph.width - 1*XMargin;
    ctx.textAlign = "center"
    if (launchStarted) {
        if(otstup<0){
            let step = (data[0].slice(-1)[0] - data[0][0])/6;
            for (let i = 0; i<5; i++){
                ctx.fillText(parseFloat(smallGraphTime[5-i]).toFixed(1) + ' c', (5-i)*(CanvasWidth)/5 + XMargin, CanvasHeight + 2*YMargin);
                ctx.strokeStyle = gridColor;
                ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin,CanvasHeight + YMargin);
                ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin);
            }   
        }else{
            let step = (data[0].slice(-1)[0] - data[0].slice(-700)[0])/6; 
            for (let i = 0; i<5; i++){
                ctx.fillText(parseFloat(smallGraphTime[5-i]).toFixed(1) + ' с', (5-i)*(CanvasWidth)/5 + XMargin, CanvasHeight + 2*YMargin);
                ctx.strokeStyle = gridColor;
                ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin,CanvasHeight + YMargin);
                ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin);
            };   
        };
    }else{
        ctx.strokeStyle = gridColor;
        ctx.textAlign = 'right';
        ctx.fillText('Ожидание контакта подъема...', ctxSmallGraphWidth + XMarginctxSmallGraph, ctxSmallGraphHeight + 2*YMargin);
        ctx.textAlign = 'center';
        for (let i = 0; i<5; i++){
            ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin,CanvasHeight + YMargin);
            ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin);
        };
    };
    ctx.stroke();
    ctx.closePath();
    ctx.textAlign = 'center';
    //Конец оформления осей
    
};
*/


function drawSmallGraph2ndAlg(data, A0, A1){
   
    drawerYCoordsSmallGraph(ctxSmallGraph,canvases[1],XMarginctxSmallGraph,YMarginctxSmallGraph,A0,A1);    

    let SelectedValueAndIndex = getSelectedRadioValueAndIndex(); 
    let key = SelectedValueAndIndex.value;//Выбранный индекс
    let stepX = (data[0].slice(-1)[0] - data[0][0])/(ctxSmallGraphWidth);
    let stepY = (A1 - A0)/(ctxSmallGraphHeight);
    let otstup = data[key].length - 701;
    //DrawerXCoordsSmallGraph2andAlg(ctxSmallGraph,canvases[1],XMarginctxSmallGraph,YMarginctxSmallGraph,data,otstup);
    drawerXCoordsSmallGraph(ctxSmallGraph,canvases[1],XMarginctxSmallGraph,YMarginctxSmallGraph,data);
    //Начало отрисовки точек на графике
        if (otstup < 0){
            let stepX = ctxSmallGraphWidth/701;
            let timeArray = data[0];
            let j = 0;
            //logData = '';
            for (let keys in data){
                if (keys != 0){
                    let color = objectColour[j];
                    let r = (color >> 16) & 0xFF;
                    let g = (color >> 8) & 0xFF;
                    let b = color & 0xFF;
                    let anotherA0 = objectA0[j];
                    let anotherA1 = objectA1[j];
                    let stepY = (ctxSmallGraphHeight)/(anotherA1 - anotherA0);
                    ctxSmallGraph.fillStyle = `rgb(${r},${g},${b})`;
                    counter = 0;
                    for(let i = 0; i< data[key].length; i++){
                        counter++;
                        x = XMarginctxSmallGraph + counter * stepX;
                        y = (anotherA1 - data[keys][i])*stepY + YMarginctxSmallGraph;
                        if (y >= YMarginctxSmallGraph & y <= ctxSmallGraphHeight + YMarginctxSmallGraph & x>=XMarginctxSmallGraph & x<=ctxSmallGraphWidth+XMarginctxSmallGraph ){
                            ctxSmallGraph.fillRect(x, y, 2, 2);
                        };
                    };
                    j++;
                }
            };
        
        }else{
            let stepX = ctxSmallGraphWidth/701;
            //let stepX = (data[0].slice(-1)[0] - data[0][data[0].length - 700])/(ctxSmallGraphWidth);
            //console.log('data[0].indexOf(data[0].slice(-1)[0]) - data[0][data[0].length - 700]): ', data[0].indexOf(data[0].slice(-1)[0]), ' - ', data[0].indexOf(data[0][data[0].length - 700]));
            let timeArray = data[0];
            let j = 0;
            //logData = '';
            for(let keys in data){
                if(keys != 0){
                    let color = objectColour[j];
                    let r = (color >> 16) & 0xFF;
                    let g = (color >> 8) & 0xFF;
                    let b = color & 0xFF;
                    let anotherA0 = objectA0[j];
                    let anotherA1 = objectA1[j];
                    let stepY = (ctxSmallGraphHeight)/(anotherA1 - anotherA0);
                    ctxSmallGraph.fillStyle = `rgb(${r},${g},${b})`;
                    counter = 0;
                    for(let i = data[key].length - 700; i< data[key].length; i++){
                        counter++;
                        x = XMarginctxSmallGraph + counter * stepX;
                        //logData = logData + 'X: '+ x + '\n'; 
                        y = (anotherA1 - data[keys][i])*stepY + YMarginctxSmallGraph; // перевод в относительные координаты
                        if (y >= YMarginctxSmallGraph & y <= ctxSmallGraphHeight + YMarginctxSmallGraph & x>=XMarginctxSmallGraph & x<=ctxSmallGraphWidth+XMarginctxSmallGraph ){ 
                            ctxSmallGraph.fillRect(x, y, 2, 2)
                        };
                    }; 
                    j++;
                };
            };
        };
        //Конец отрисовки точек на графике
};


function startLaunchTimer(){
    launchTimerID = setInterval(updateLaunchTime(), 100)
};

function stopLaunchTimer(){
    clearInterval(launchTimerID);
};

function updateLaunchTime(){
    launchTime = 0.1 + parseFloat(launchTime);
    //console.log(launchTime);
    checkLaunchTime = parseFloat(launchTime);
    if (checkLaunchTime>5) {
        for (var i = 0; i < smallGraphTime.length; i++) {
            smallGraphTime[i] = parseFloat(checkLaunchTime).toFixed(1) - (5-i);
        }
    }else{
        for (var i = 0; i < smallGraphTime.length; i++) {
            smallGraphTime[i] = ((checkLaunchTime/6).toFixed(1))*i;
        };
    };
};

//Обновление значения полётного времени
function updateHeaderLaunchTime(){
    if (DataForDraw1 !== null){
        if (DataForDraw1[0][DataForDraw1[0].length-2] !== undefined){
            let time = DataForDraw1[0][DataForDraw1[0].length-2].toFixed(1).toString().replace(',', '.');
            document.getElementById('launch-time').textContent = time;
        };
    };
}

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
    }
};

function showGraph(indexParam){
    let selectedIndex = getSelectedRadioValueAndIndex();
    var A0 = parseFloat(objectA0[selectedIndex.index]);
    var A1 = parseFloat(objectA1[selectedIndex.index]);
    
    if (drawWith2ndAlgFlag) {
        drawSmallGraph2ndAlg(DataForDraw1, A0, A1);
    }else{
        //drawGraph(DataForDraw1,A0,A1);
        drawSmallGraphMainAlgorithm(DataForDraw1,canvases[1].height - 2*YMarginctxSmallGraph,canvases[1].width - 1*XMarginctxSmallGraph,A0,A1)
    };
    drawGraph2(DataForDraw1,canvases[0].height - 2*YMarginctxBigGraph, canvases[0].width - 1*XMarginctxSmallGraph,A0,A1);
//    console.log("showGraph вызван");
};


//Очистка лишней информации со страницы при перезаписи файла us0
function clearGraphs(){
    
    // Чистим канвас
    ctxBigGraph.clearRect(0,0,ctxBigGraph.width,ctxBigGraph.height);
    
    const image = new Image();
    image.src = '/static/img/background_canvas_logo.png';
    image.onload = function(){
        ctxBigGraph.drawImage(image,(ctxBigGraph.width - image.width)/2,(ctxBigGraph.height - image.height)/2 - 20);
    };
    ctxBigGraph.textAlign = "center"
    ctxBigGraph.font = 'bold 40px Arial,sans-serif';
    
    
    smallGraphTime = [0, 1, 2, 3, 4, 5];
    launchTime = parseFloat(0).toFixed(1);

    
    recivedDicCount = 0;
    drawingTopGraphFlag = false
    textStringBigGraph = "Ожидание контакта подъема...";
    ctxBigGraph.fillStyle = 'black';
    ctxBigGraph.fillText(textStringBigGraph,(ctxBigGraph.width/2),(ctxBigGraph.height - image.height - 20));
    console.log('clearGraphs отработал');
};
function clearFormular(){
    for (let i = 0; i < eventName.length; i++){
        let index = seansEventIndexes[i];
        cell = document.getElementById('event-time-' + index);
        cell.parentElement.classList.add('flight-events__real-time_empty');
        cell.textContent = '';
    };
};


//Отправка инф-ции о рестарте пуска на бэк
function restartLaunch(){    
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "/restart_launch/", true); // true означает асинхронный запрос
    xhr.onreadystatechange = function() {
        if (xhr.readyState === 4 && xhr.status === 200) {
            console.log('%c Launch restarted', 'color: #ff0000');
        };
    };
    xhr.send();
    launchStarted = false;
    drawWith2ndAlgFlag = false;
};


//Функция очистки памяти
function clearData(){
    if (DataForDraw1 !== null) {
        Object.keys(DataForDraw1).forEach(key => DataForDraw1[key]= null);
    };
    
    //Object.keys(DataForDraw2).forEach(key => DataForDraw2[key]= null);
    console.log("DataForDraw1 после обнуления: ", DataForDraw1);
    console.log("DataForDraw2 после обнуления: ", DataForDraw2);
    //DataForDraw1 = null;
    DataForDraw1 = {};
    DataForDraw1[0] = [0];
    for(let i = 0;i < seansParamIndexes.length; i++){
        const key = seansParamIndexes[i];
        DataForDraw1[key] = [-99999];
    };
    DataForDraw2 = {};
    for(let i = 0;i < seansParamIndexes.length; i++){
        const key = seansParamIndexes[i];
        DataForDraw2[key] = {};
        DataForDraw2[key]["Time"] = [];
        DataForDraw2[key]["Value"] = [];
    };
};


//Функция дозаписи в память или очистки формы
function addData(receivedDic) {
    if (receivedDic['reloadFile'][0]) {
        launchStarted = false;
//        console.log('receivedDic with reloadFile = true: ', receivedDic);
        Object.keys(DataForDraw1).forEach(key => DataForDraw1[key]= null);
        console.log("AfterNULL", DataForDraw1);
        //DataForDraw1 = null;
        DataForDraw1 = {};
        DataForDraw1[0] = [];
    //     //console.log("DataForDraw1",DataForDraw1)
        for(let i = 0;i < seansParamIndexes.length; i++){
            const key = seansParamIndexes[i];
            DataForDraw1[key] = [-99999];
            //console.log(recivedDic["reloadFile"][0]);
        };
        clearGraphs();
        clearFormular();
        console.log("DataForDraw1 очищен");
        console.log("DataForDraw1: ", DataForDraw1)
        //fillEmptyObject1(DataForDraw1, recivedDic);
        //fillEmptyObject2(DataForDraw2, recivedDic);
    };
    //if (receivedDic['timeZeroing'][0]) {
    if (receivedDic['reloadFile'][0]) {
        clearData();
        clearGraphs();
        console.log("DataForDraw1 очищен");
        console.log("DataForDraw1: ", DataForDraw1)
        //fillEmptyObject1(DataForDraw1, recivedDic);
        //fillEmptyObject2(DataForDraw2, recivedDic);
    };
    
    fillEmptyObject1(DataForDraw1, receivedDic);
    //fillEmptyObject2(DataForDraw2, receivedDic);
    FillDataForDraw(DataForDraw2,receivedDic);
    console.log("Нижний график (DataForDraw1) отрисован, обнуления не было")
    
    if (receivedDic[0]!=undefined) {
        var MaxTimeValue = receivedDic[0][0];
        for (i=0;i<(receivedDic[0].length);i++){
            
                if (MaxTimeValue < receivedDic[0][i]){
                    MaxTimeValue = receivedDic[0][i];
                    //maxArray[i] = MaxTimeValue; 
                    //console.error(maxArray);
                };
            
        };
    };
};


//Скачивание лога пришедших сообщений
function downloadLogs(logData, filename){
    const blob = new Blob([logData.toString()], {type: 'text/plain'});
    
    //Формирование строки с датой-временем для именования скачиваемого файла логов
    let currentDateTime = new Date()
    
    let currentYear = String(currentDateTime.getFullYear());
    let currentMonth = ('0' + String(currentDateTime.getMonth() + 1)).slice(-2);
    let currentDay = ('0' + String(currentDateTime.getDate())).slice(-2);
    let currentHours = ('0' + String(currentDateTime.getHours())).slice(-2);
    let currentMinutes = ('0' + String(currentDateTime.getMinutes())).slice(-2);
    let currentSeconds = ('0' + String(currentDateTime.getSeconds())).slice(-2);
    
    let currentDateTimeString = currentHours + '-' + currentMinutes + '-' + currentSeconds + '_' + currentDay + '-' + currentMonth + '-' + currentYear;
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);    
    link.download = filename + '_' + currentDateTimeString + '.log';
    
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
};

//Кнопка скачивания пришедших WS сообщений
document.getElementById('downloadWSLogReceived').addEventListener('click', () => {
    downloadLogs(messagesReceived, 'ws_messages_received');
});

//Кнопка скачивания всех сообщений консоли
document.getElementById('downloadConsoleLog').addEventListener('click', () => {
    downloadLogs(logData, 'log_data');
});


document.addEventListener('DOMContentLoaded', () => {
    //initCustomSelects();
    initAxisParams(); //CHART.JS----------------------------------------------------------------------------------
    initTableObservers();
});
/*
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


// Функция динамического изменения размеров графиков и их перерисовка
function resizeCanvas(){
    // Получаем реальные размеры блока с графиком
    const rect = document.querySelector('.graphics__item').getBoundingClientRect();
    canvases[1].width = rect.width;
    canvases[1].height = rect.height - 0;
    
    canvases[0].width = rect.width;
    canvases[0].height = rect.height - 0;
    
    let selectedIndex = getSelectedRadioValueAndIndex();
    var A0 = parseFloat(objectA0[selectedIndex.index]);
    var A1 = parseFloat(objectA1[selectedIndex.index]);
    
    // Перерисовываем маленький график
    ctxSmallGraph.clearRect(0,0,canvases[1].width,canvases[1].height)
    drawSmallGraphMainAlgorithm(DataForDraw1,canvases[1].height - 2*YMarginctxSmallGraph, canvases[1].width - 1*XMarginctxSmallGraph,A0,A1)
    
    // Перерисовываем большой график
    ctxBigGraph.clearRect(0,0,canvases[0].width,canvases[0].height)
    drawGraph2(DataForDraw1,canvases[0].height - 2*YMarginctxBigGraph,canvases[0].width - 1*XMarginctxBigGraph, A0, A1);
};

// Слушатель события на изменения размеров окна
window.addEventListener('resize', resizeCanvas)

