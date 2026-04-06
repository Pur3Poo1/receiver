document.addEventListener('DOMContentLoaded', function(){
console.log('readFromWebSocket script started');
}, false);

const receivedCoordsDiv = document.getElementById('receivedCoords')
let webSocketClient = new WebSocket('ws://' + WSIp + ':' + WSPort); 
console.log('WS IP: '+ WSIp + ':' + WSPort)

//Функции для клиента сервера веб-сокетов
webSocketClient.onopen = () => {
    webSocketClient.send(seansFileName+"_"+sessFileName);
    setInterval(updateTime, 1000);
};

webSocketClient.onmessage = function(event) {
    var message = event.data;
    receivedDic = JSON.parse(message);
    //console.log("receivedDic: ", receivedDic);
    
    //Логирование полученных сообщений
    //messagesReceived = messagesReceived + "Получено сообщение: " + JSON.stringify(receivedDic) + '\n';
    
    let selectedIndex = getSelectedRadioValueAndIndex();
    var A0 = parseFloat(objectA0[selectedIndex.index]);
    var A1 = parseFloat(objectA1[selectedIndex.index]);
    
    if (receivedDic['skippedMessage'][0]===true) {
        gotSkippedMessage = true;
        clearData();
        checkLaunchEvents(receivedDic);
        console.log('%c Skipped data received', 'color: #00ff00');
        console.log('receivedDic = ', receivedDic)
        //logData = logData + receivedDic;
        launchStarted = true;
        recordSkippedData(DataForDraw1, receivedDic);
        //console.log("DataForDraw1 (check): ", DataForDraw1);
        
        widthSmallGraph = canvases[1].width - 1*XMarginctxSmallGraph;
        heightSmallGraph = canvases[1].height - 2*YMarginctxSmallGraph;
        
        widthBigGraph = canvases[0].width - 1*XMarginctxBigGraph;
        heightBigGraph = canvases[0].height - 2*YMarginctxBigGraph;
        
        drawGraph2(DataForDraw1,heightBigGraph,widthBigGraph,A0, A1);
        
        if (drawWith2ndAlgFlag) {
            drawSmallGraph2ndAlg(DataForDraw1, A0, A1);
        }else{
            drawSmallGraphMainAlgorithm(DataForDraw1,heightSmallGraph, widthSmallGraph,A0,A1)
        };
        let cell = document.getElementById('event-time-' + seansEventIndexes[selectedIndex.index]);
        cell.parentElement.classList.remove('flight-events__real-time_empty');
        cell.textContent = '0.000';
    }else{
        addData(receivedDic);
        
        //console.log("object a0:",objectA0)

        checkLaunchEvents(receivedDic);
        if (launchStarted){
            recivedDicCount++; 
            //console.log('recivedDicCount = ', recivedDicCount);
            checkInvalidTime(DataForDraw1);
        };
        
        widthSmallGraph = canvases[1].width - 1*XMarginctxSmallGraph;
        heightSmallGraph = canvases[1].height - 2*YMarginctxSmallGraph;
        
        widthBigGraph = canvases[0].width - 1*XMarginctxBigGraph;
        heightBigGraph = canvases[0].height - 2*YMarginctxBigGraph;
        
        drawGraph2(DataForDraw1,heightBigGraph,widthBigGraph, A0, A1);
        
        checkInvalidTime(DataForDraw1);
        if (drawWith2ndAlgFlag) {
            drawSmallGraph2ndAlg(DataForDraw1, A0, A1);
        }else{
            drawSmallGraphMainAlgorithm(DataForDraw1,heightSmallGraph,widthSmallGraph,A0,A1)
        };
        //SmallGraphDrawer(DataForDraw2,A0,A1);
        //console.log("DataForDraw1 (check): ", DataForDraw1);
    };
    
    document.querySelector('.time_countdown').classList.add('d-none');
    document.querySelector('.time_flight').classList.remove('d-none');
    
    
    updateHeaderLaunchTime();
};

webSocketClient.onclose = function(event) {
  console.log('Соединение закрыто: ', event.code, event.reason);
};

webSocketClient.onerror = function(event) {
    // Проверяем поддержку уведомлений в браузере
if ("Notification" in window) {
  // Проверяем разрешение на показ уведомлений
  if (Notification.permission === "granted") {
    // Создаем уведомление
    var notification = new Notification("Ошибка подключения", {
      body: "Не удалось подключиться к серверу WebSocket.",
    });
  } else if (Notification.permission !== "denied") {
    // Запрашиваем разрешение на показ уведомлений
    Notification.requestPermission().then(function(permission) {
      if (permission === "granted") {
        // Создаем уведомление
        var notification = new Notification("Ошибка подключения", {
          body: "Не удалось подключиться к серверу WebSocket.",
        });
      }
    });
  }
}
    console.error('Ошибка соединения');
};
