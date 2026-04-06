//Инициализация размеров холстов графиков
let graphContainers = document.querySelectorAll('.graphics__item');
let canvases = document.querySelectorAll('.chart-canvas');


graphContainers.forEach((cont, ind) => {
    canvases[ind].width = cont.offsetWidth;
    canvases[ind].height = cont.offsetHeight;
});

var ctxSmallGraph = document.getElementById('canvas_small_graph').getContext("2d"); //ввод переменной "линия" 2д формата
var ctxBigGraph = document.getElementById('canvas_big_graph').getContext("2d"); //ввод переменной "линия" 2д формата


//Отступы 1 и 2 канваса, ширина рабочей зоны канваса, высота рабочей зоны канваса
var XMarginctxSmallGraph = canvases[1].width * 0.05; // Отступ по Х 1-го канваса
var YMarginctxSmallGraph = canvases[1].height * 0.06; // Отступ по Y 1-го канваса
var XMarginctxBigGraph = canvases[0].width * 0.05; // Отступ по Х 2-го канваса
var YMarginctxBigGraph = canvases[0].height * 0.06; // Отступ по Y 2-го канваса

//Функция которая центрирует изображение на канвасе (зачем она вообще тут)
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

//Функция отрисовывает фон на канвасах перед стартом 
function drawCanvasBackground(){
    const image = new Image();
    image.src = '/static/img/background_canvas_logo.png';
    image.onload = function(){
        drawCenteredImage(ctxSmallGraph, image, canvases[1].width - 1*XMarginctxSmallGraph, canvases[1].height - 2*YMarginctxSmallGraph);
        drawCenteredImage(ctxBigGraph, image, canvases[0].width - 1*XMarginctxBigGraph, canvases[0].height - 2*YMarginctxBigGraph);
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

//Функция которая запоминает нажатую кнопку в радиогруппе и индекс параметра и порядковый номер value и index UTILITY?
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

// Функция отрисовки оси Oy и горизональной части сетки большого (полного) графика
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
    ctx.font = `bold ${YMargin*0.75}px RobotoMono,sans-serif`; // Настройка шрифта
    ctx.fillStyle = `rgb(${r},${g},${b})`; // Цвет заливки фигуры

    CanvasHeight = Graph.height - 2*YMargin;
    CanvasWidth = Graph.width - 1*XMargin;
    //Рисование первой оси Y 
    ctx.textAlign = "right" // Выравнивание текста
    for (let i = 0; i <= 5; i++) {
        ctx.fillText((A1 - i*(A1-A0)/5).toFixed(1), XMargin*0.75, i*(CanvasHeight)/5 + YMargin); // отрисовка значения для оси Oy
        //Отрисовка горизонтальной линии
        ctx.setLineDash([6, 6]); // выбор пунктирной линии
        ctx.moveTo(XMargin, i*(CanvasHeight)/5 + YMargin); // Начальная точка для горизонтальной линии
        ctx.lineTo(Graph.width - 0*XMargin, i*CanvasHeight/5 + YMargin); // Конечная точка горизонтальной линии
        
        if ((A1 - i*(A1-A0)/10).toFixed(1) == 0){
            var nullcount = 1; 
        };
    };
    ctx.textAlign = "center"
};

// Функция отрисовки оси Оx и вертикальной части сетки большого (полного) графика
function drawerXCoordsBigGraph(ctx,Graph,XMargin,YMargin,data){
    ctx.fillStyle = "black"; // Цвет заливки фигуры
    CanvasHeight = Graph.height - 2*YMargin;
    CanvasWidth = Graph.width - 1*XMargin;
    ctx.textAlign = "center"  // Выравнивание текста
    let step = (data[0].slice(-3)[0] - 0)/5;
    for (let i = 0; i<6; i++){
        if (i == 0){   
            ctx.textAlign = 'right'; // Выравнивание текста
        }else if (i == 5){   
            ctx.textAlign = 'left'; // Выравнивание текста
        }else{
            ctx.textAlign = 'center'; // Выравнивание текста
        };
        ctx.fillText((data[0].slice(-3)[0] - i*step).toFixed(0) + ' с', (5-i)*(CanvasWidth)/5 + XMargin,Graph.height - YMargin/4); // отрисовка значения для оси Ox
        //Отрисовка вертикальной линии
        ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin, CanvasHeight + YMargin); // Начальная точка для вертикальной линии
        ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin); // Конечная точка вертикальной линии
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

// Функция отрисовки оси Oy и горизональной части сетки маленького графика
function drawerYCoordsSmallGraph(ctx,Graph,XMargin,YMargin,A0,A1){
    
    ctx.clearRect(0,0,Graph.width,Graph.height); // чистим "канвас" 
    
    // Рисование оси Oy и Ox
    
    ctx.fillStyle = "black"; // !!Установка цвета заливки!!
      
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
            ctx.setLineDash([6, 6]);
            ctx.moveTo((5-i)*(CanvasWidth)/5 + XMargin,CanvasHeight + YMargin);
            ctx.lineTo((5-i)*(CanvasWidth)/5 + XMargin, YMargin);
        };
        
    // До Контакта Подъема отрисовываем график без шкалы времени, вместо неё фраза: "Ожидание контакта подъема"     
    }else{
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

// Функция отрисовки маленького графика основной алгоритм ++++++++++++++++++++++++++++++++++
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
            ctxSmallGraph.fillStyle = `rgb(${r},${g},${b})`; // Изменяем цвет заливки будущей фигуры +++++++++++++++++++++++++++++++++++++++++++
            counter = 0;
            for(let i = startIndex; i< data[keys].length; i++){
                if (data[keys][i] !== null){
                    counter++;
                    x = XMarginctxSmallGraph + counter * stepX;// Подумать над вычислением относительной координаты X
                    y = Math.floor(height - (data[keys][i] - anotherA0)/stepY); // перевод в относительные координаты
                    if (y >= YMarginctxSmallGraph & y <= height & x>=XMarginctxSmallGraph & x<=width + 2*XMarginctxSmallGraph){ 
                        ctxSmallGraph.fillRect(x,y + YMarginctxSmallGraph,2, 2); // Рисует залитый прямоугольник 2 на 2 +++++++++++++++++++++++++++++++++++++++
                    };
                };
            };
            j++;
        };
    };
}

function showGraph(indexParam){
    let selectedIndex = getSelectedRadioValueAndIndex();
    var A0 = parseFloat(objectA0[selectedIndex.index]);
    var A1 = parseFloat(objectA1[selectedIndex.index]);
    
    drawSmallGraphMainAlgorithm(DataForDraw1,canvases[1].height - 2*YMarginctxSmallGraph,canvases[1].width - 1*XMarginctxSmallGraph,A0,A1)
    drawGraph2(DataForDraw1,canvases[0].height - 2*YMarginctxBigGraph, canvases[0].width - 1*XMarginctxSmallGraph,A0,A1);
    //console.log("showGraph вызван");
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

document.addEventListener('DOMContentLoaded', () => {
    //initCustomSelects();
    initAxisParams();
    //initTableObservers();
});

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
