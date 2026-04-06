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

//Формирование шапки страницы: Имя РН, ПУ,
let header = document.querySelector('.launch-specs__config');
header.textContent = headerSeans[0] + ", " + headerSeans[3];
header = document.querySelector('.launch-specs__start');
header.textContent = headerSeans[1] + " " + headerSeans[2];
delete header;
//Конец формирования шапки страницы: Имя РН, ПУ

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
