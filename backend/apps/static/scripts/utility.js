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
