from django.shortcuts import render
from django.http import HttpResponse
from apps import forms
from django.views.decorators.csrf import csrf_exempt
from django.http import HttpResponseRedirect
import struct
from django.core.files.storage import FileSystemStorage
from django.conf import settings
import os
import json
import datetime

#Импорты для сервера веб-сокетов:
import asyncio
import threading
from concurrent.futures import ThreadPoolExecutor
#import json

#WEBSOCKET_SERVER_PATH =
from .websockets import *
#from .websockets.server import WebSocketServerProtocol

#Импорты для чтения seans файла:
import re

#Импорты для отслеживания увеличения двоичного файла
import time
import io
#import shutil

#Импорт для чтения файла конфига
import configparser
import sys
import locale


# Create your views here.


#Глобальные переменные (нужны только в этом файле, не выносим в отдельный файл)
lastFileSize = -1
fileSizeChanged = False
checkingSizeLoop = None
stopCheckingFlag = False
bytesBeforeZeroing = 0              #Байты для пропуска при обнулении файла
bytesHeaderPassport = 0             #Длина паспортов в файле us0
seansTxtDir = ''
parUs0Dir = ''

launchInProgress = False
needClearData = False
startLaunchByte = -1
startLaunchIndex = -1

connectionsList = []
fileHandlersList = {}
managerIsActive = False
currentPos = -1
paramList = {}
graphParamList = {}
tableParamList = {}
seansEventIndexes = []

#Чтение IP и порта сервера веб-сокетов
config = configparser.ConfigParser()
config.read(settings.BASE_DIR + '/apps/static/config.cfg', encoding='cp866')
WSIp = config.get('Network', 'wsIp')
WSPort = config.get('Network', 'wsPort')

#Функция сохранения отправленного websocket сообщения в логи
def logMessageWSSend(message):
    logFile = open(settings.BASE_DIR + "/logs/WS-sent-messages.log","a")
    logFile.write(str(datetime.datetime.now()) + ': ' + str(message)+"\n")

#Загрузка настроек виртуальной среды
def loadEnvSettings():
    global config

    lc_all = config.get('Env', 'LC_ALL')
    print ('LC_ALL = ', lc_all)
    #locale.setlocale(locale.LC_ALL, lc_all)
    #os.environ['PYTHONIOENCODING'] = lc_all

    #import importlib
    #importlib.reload(sys)
    #sys.setdefaultencoding(lc_all)

loadEnvSettings()
print('Coding: ', sys.getfilesystemencoding())

#Настройка сервера веб-сокетов

#Функция получения номера байта с контактом подъема
async def getStartLaunchByte(fileRequest):

    sessName = fileRequest[0:fileRequest.find("_")]
    us0Name = fileRequest[fileRequest.find("_")+1:]

    sessName = seansTxtDir + '/' + sessName
    us0Name = parUs0Dir + '/' + us0Name

    with open(sessName, encoding='cp866') as seansFile:
        words = []
        for line in seansFile:
            if len(words) == 0:
                print(re.split('Дата пуска:|Время старта:|ДМВ', line))
                words.append(re.split('Дата пуска:|Время старта:|ДМВ', line))
                words[0][1] = re.split('года', words[0][1], 1)[0]
                for i in range(len(words[0])):
                    words[0][i] = words[0][i].strip()
            else:
                words.append(re.findall(r'\S+', line))

        numberOfScreens = words[1][0]

        numberOfParamsTop = []
        numberOfParamsBottom = []
        for i in range(int(numberOfScreens)):
            numberOfParamsTop.append(words[2+i][0])
            numberOfParamsBottom.append(words[2+i][1])

        for element in numberOfParamsTop:
            indexElement = numberOfParamsTop.index(element)
            numberOfParamsTop[indexElement] = int(element)
        for element in numberOfParamsBottom:
            indexElement = numberOfParamsBottom.index(element)
            numberOfParamsBottom[indexElement] = int(element)

        numberOfParams = sum(numberOfParamsBottom) + sum(numberOfParamsTop)
# объединить параметры в одну структуру
        global graphParamList
        for i in range(numberOfParams):
            graphParamList[words[2+len(numberOfParamsTop)+i][0]] = -1
            #print(json.dumps(words[2+len(numberOfParamsTop)+i][0]))
            
        #graphParamList['ВРЕМЯ'] = -1
        #print(graphParamList)
        numLaunchEvents = int(words[3+numberOfParamsTop[0]][0])

        global tableParamList
        for i in range(numLaunchEvents):
            tableParamList[words[4+numberOfParams+i][0]] = -1
            print(json.dumps(words[4+numberOfParams+i][0]))
        seansFile.close()

    #Работа с файлом par.us0
    with open (us0Name, 'rb') as fileHandler:
        headerChunk = fileHandler.read(40)

        passportQuantity = headerChunk[36:38]    #целое число
        commentSize = headerChunk[39:40]         #целое число

        passportQuantity = struct.unpack('H', passportQuantity)[0]
        commentSize = struct.unpack('b', commentSize)

        headerPassportLenght = 40 + commentSize[0] + 32 * passportQuantity
        if commentSize[0] == 0:
            comment = 'Отсутствует'
        else:
            commentDt = fileHandler.read(4)
            commentDt = struct.unpack('f',commentDt)
            if commentSize[0] > 4:
                commentText = fileHandler.read(commentSize[0] - 4)

        global paramList
#        paramList = {}
        for i in range(passportQuantity):
            passportChunk = fileHandler.read(32)
            # Некоторые строки имеют 0, потом пробелы, потом снова 0
            curParamName = str(passportChunk[:12].decode('ibm866')).strip('\0').strip().strip('\0')
            #currr = json.dumps(curParamName)
            #print(curParamName)#+":"+currr)#str(len(curParamName)))#graphParamList.get(curParamName.strip(),"No")))
# можно объединить эти 2 массива, потом данные объединяются
            paramId = struct.unpack('H', passportChunk[12:14])[0]
            if curParamName in graphParamList.keys() or curParamName in tableParamList.keys() or paramId==0: #сделать массивом, а не словарем
                paramList[paramId] = struct.unpack('B', passportChunk[15:16])[0]
#           if curParamName in list(tableParamList.keys()):
#               tableParamList[curParamName] = {"paramID":struct.unpack('H', passportChunk[12:14])[0],"paramType":struct.unpack('B', passportChunk[15:16])[0]}
#        fileHandler.close()

#        print("What's been read:")
        print(paramList)
        #print(tableParamList)

        us0DataPosition = fileHandler.tell();
        readFileFlag = True
        blockSize = 60*1024
        currentSize = 0
        prevSize = currentSize
        global currentPos
        global launchInProgress
        currentPos = us0DataPosition
        global previousTime
        previousTime = None


    print('getStartLaunchByte() started')
    with open (us0Name, 'rb') as fileHandler:
        headerChunk = fileHandler.read(40)

        passportQuantity = headerChunk[36:38]    #целое число
        commentSize = headerChunk[39:40]         #целое число

        passportQuantity = struct.unpack('H', passportQuantity)[0]
        commentSize = struct.unpack('b', commentSize)[0]

        headerPassportLenght = 40 + commentSize + 32 * passportQuantity

        fileHandler.seek(40 + commentSize)

        #global paramList
        #global graphParamList

        #paramList = {}
        #for i in range(passportQuantity):
            #passportChunk = fileHandler.read(32)
            #curParamName = str(passportChunk[:12].decode('ibm866')).strip('\0').strip().strip('\0')
            #paramId = struct.unpack('H', passportChunk[12:14])[0]
            #if curParamName in graphParamList.keys() or curParamName in tableParamList.keys() or paramId==0: #сделать массивом, а не словарем
                #paramList[paramId] = struct.unpack('B', passportChunk[15:16])[0]

        paramIndexes = paramList
        print('paramIndexes: ', paramIndexes)

        fileHandler.seek(headerPassportLenght)
        chunk = fileHandler.read()

    for i in range(int(len(chunk)/6)):
        indexValueHandler = chunk[0+i*6 : 2+i*6]
        paramValueHandler = chunk[2+i*6 : 6+i*6]

        indexValue = struct.unpack('H', indexValueHandler)[0]

        if indexValue not in paramIndexes.keys():
            continue

        if paramIndexes[indexValue] == 0:
            paramValue = struct.unpack('f', paramValueHandler)[0]
        elif paramIndexes[indexValue] == 6:
            paramValue = struct.unpack('I', paramValueHandler)[0]
        elif paramIndexes[indexValue] == 1:
            paramValue = struct.unpack('i', paramValueHandler)[0]
        elif paramIndexes[indexValue] == 3:
            paramValue = struct.unpack('f', paramValueHandler)[0]

        global startLaunchIndex
        global seansEventIndexes
        startLaunchIndex = seansEventIndexes[0]

        #global tableParamList
        #for i in range(numLaunchEvents):
            #tableParamList[words[4+numberOfParams+i][0]] = -1
            #print(json.dumps(words[4+numberOfParams+i][0]))
        #seansFile.close()

        if indexValue == startLaunchIndex:
            global launchInProgress
            launchInProgress = True
            global currentPos
            launchInProgress = True
            global startLaunchByte
            startLaunchByte = headerPassportLenght + (i + 1) * 6
            print ('headerPassportLenght + (i + 1) * 6: ', headerPassportLenght,  ' + ', (i + 1), ' * 6')
            break

    print('headerPassportLenght = ', headerPassportLenght)
    print('getStartLaunchByte() ended')
    print ('startLaunchIndex = ', startLaunchIndex)
    print('startLaunchByte = ', startLaunchByte)

#Функция досылки данных при подключении клиента непосредственно во время пуска
async def sendSkippedData(fileRequest, websocket, paramList):
    print('sendSkippedData started')

    us0Name = fileRequest[fileRequest.find("_")+1:]
    us0Name = parUs0Dir + '/' + us0Name

    #global paramList

    global launchInProgress
    if (launchInProgress):
        global currentPos
#        print('currentPos = ', currentPos)
        global startLaunchByte

        with open(us0Name, 'rb') as file:
            print('startLaunchByte = ', startLaunchByte)
#            if (startLaunchByte == -1):
#                startLaunchByte = currentPos
            file.seek(startLaunchByte)
            skippedBytes = os.path.getsize(us0Name) - startLaunchByte  #currentPos - startLaunchByte
            print('os.path.getsize(us0Name) - startLaunchByte = ', skippedBytes)
            if (skippedBytes>0):

                global needClearData
                needclearData = False

                skippedData = file.read(skippedBytes)
                global previousTime
                previousTime = None
                skippedDataMessageStr = await decodeData1(skippedData, paramList, previousTime)

                skippedDataMessage = json.loads(skippedDataMessageStr)
                skippedDataMessage['skippedMessage'] = []
                skippedDataMessage['skippedMessage'].append(True)
                #print('SkippedDataMessage = ', skippedDataMessage)
                skippedDataMessageStr = json.dumps(skippedDataMessage)
                #print('skippedDataMessage = ', skippedDataMessage)

                await websocket.send(skippedDataMessageStr)
                print('Skipped message sended to ', str(websocket), ', ', skippedBytes, ' bytes')

                logMessageWSSend('Message: ' + skippedDataMessageStr + '\n')

                currentPos = startLaunchByte + skippedBytes
                print('currentPos = ', currentPos)

    print('sendSkippedData ended')

async def handleConnection(websocket, path):
    print("ClientConnected, waiting for client file request...")
    try:
        fileRequest = await websocket.recv()
    except:
        print("Disconnected before getting data")
        return
    connectionsList.append(websocket)
    print("Got data, demanded file is: "+fileRequest+", now in connection list: ")
    print(connectionsList)

    us0Name = fileRequest[fileRequest.find("_")+1:]
    us0Name = parUs0Dir + '/' + us0Name

    await getStartLaunchByte(fileRequest)
    global paramList
    await sendSkippedData(fileRequest, websocket, paramList)

    if fileRequest not in fileHandlersList:
        print("Starting new file-reading thread for file "+fileRequest)
        fileHandlersList[fileRequest] = []

        clientConnectionLoop = asyncio.new_event_loop()
        asyncio.set_event_loop(clientConnectionLoop)
#                    webServerLoop.run_until_complete(startUs0Server())                    
#                    conManager = threading.Thread(target =serverStart, args=())#, daemon=True)
        fileManager = threading.Thread(target = clientConnectionLoop.run_until_complete, args=(startFileReader(fileRequest),))#, daemon=True)
        fileManager.start()
        #fileManager.join()

    fileHandlersList[fileRequest].append(websocket)
    print("File handlers are: ")
    print(fileHandlersList)

    # не факт что тут правильно удаление из списка
    try:
        await websocket.wait_closed()
    finally:
        #print(f"closing websocket: {websocket}")
        for fileHandle in fileHandlersList.keys():
            if websocket in fileHandlersList[fileHandle]:
                fileHandlersList[fileHandle].remove(websocket)
        connectionsList.remove(websocket)
        print("client disconnected")
        #print(f"connected clients after disconnect:{connectionsList}")
        print("file handlers:")
        print(fileHandlersList)
        #for key,val in fileHandlersList.items():
        #    print(f"size of {key}: {len(val)}")



async def startFileReader(fileRequest):
    # 1. Парсим строку, выделяя имя сеанса и паруса
    # 2. Читаем сеанс, выбираем данные
    # 3. Формируем список с параметрами
    # 4. Читаем парус в цикле, вначале проверяем, есть ли клиенты (если нет, выходим из цикла). Если данных нет, делаем паузу

    sessName = fileRequest[0:fileRequest.find("_")]
    us0Name = fileRequest[fileRequest.find("_")+1:]

    sessName = seansTxtDir + '/' + sessName
    us0Name = parUs0Dir + '/' + us0Name

    with open(sessName, encoding='cp866') as seansFile:
        words = []
        for line in seansFile:
            if len(words) == 0:
                print(re.split('Дата пуска:|Время старта:|ДМВ', line))
                words.append(re.split('Дата пуска:|Время старта:|ДМВ', line))
                words[0][1] = re.split('года', words[0][1], 1)[0]
                for i in range(len(words[0])):
                    words[0][i] = words[0][i].strip()
            else:
                words.append(re.findall(r'\S+', line))

        numberOfScreens = words[1][0]

        numberOfParamsTop = []
        numberOfParamsBottom = []
        for i in range(int(numberOfScreens)):
            numberOfParamsTop.append(words[2+i][0])
            numberOfParamsBottom.append(words[2+i][1])

        for element in numberOfParamsTop:
            indexElement = numberOfParamsTop.index(element)
            numberOfParamsTop[indexElement] = int(element)
        for element in numberOfParamsBottom:
            indexElement = numberOfParamsBottom.index(element)
            numberOfParamsBottom[indexElement] = int(element)

        numberOfParams = sum(numberOfParamsBottom) + sum(numberOfParamsTop)
# объединить параметры в одну структуру
        global graphParamList
        for i in range(numberOfParams):
            graphParamList[words[2+len(numberOfParamsTop)+i][0]] = -1
            #print(json.dumps(words[2+len(numberOfParamsTop)+i][0]))
            
        #graphParamList['ВРЕМЯ'] = -1
        #print(graphParamList)
        numLaunchEvents = int(words[3+numberOfParamsTop[0]][0])

        global tableParamList
        for i in range(numLaunchEvents):
            tableParamList[words[4+numberOfParams+i][0]] = -1
            print(json.dumps(words[4+numberOfParams+i][0]))
        seansFile.close()

    #Работа с файлом par.us0
    with open (us0Name, 'rb') as fileHandler:
        headerChunk = fileHandler.read(40)

        passportQuantity = headerChunk[36:38]    #целое число
        commentSize = headerChunk[39:40]         #целое число

        passportQuantity = struct.unpack('H', passportQuantity)[0]
        commentSize = struct.unpack('b', commentSize)

        headerPassportLenght = 40 + commentSize[0] + 32 * passportQuantity
        if commentSize[0] == 0:
            comment = 'Отсутствует'
        else:
            commentDt = fileHandler.read(4)
            commentDt = struct.unpack('f',commentDt)
            if commentSize[0] > 4:
                commentText = fileHandler.read(commentSize[0] - 4)

        #global paramList
        paramList = {}
        for i in range(passportQuantity):
            passportChunk = fileHandler.read(32)
            # Некоторые строки имеют 0, потом пробелы, потом снова 0
            curParamName = str(passportChunk[:12].decode('ibm866')).strip('\0').strip().strip('\0')
            #currr = json.dumps(curParamName)
            #print(curParamName)#+":"+currr)#str(len(curParamName)))#graphParamList.get(curParamName.strip(),"No")))
# можно объединить эти 2 массива, потом данные объединяются
            paramId = struct.unpack('H', passportChunk[12:14])[0]
            if curParamName in graphParamList.keys() or curParamName in tableParamList.keys() or paramId==0: #сделать массивом, а не словарем
                paramList[paramId] = struct.unpack('B', passportChunk[15:16])[0]
#           if curParamName in list(tableParamList.keys()):
#               tableParamList[curParamName] = {"paramID":struct.unpack('H', passportChunk[12:14])[0],"paramType":struct.unpack('B', passportChunk[15:16])[0]}
#        fileHandler.close()

#        print("What's been read:")
        print(paramList)
        #print(tableParamList)

        global startLaunchByte
        if startLaunchByte != -1:
            fileHandler.seek(os.fstat(fileHandler.fileno()).st_size)

        us0DataPosition = fileHandler.tell();
        readFileFlag = True
        blockSize = 60*1024
        currentSize = 0
        prevSize = currentSize
        global currentPos
        print('currentPos in startFileReader: ', currentPos)
        global launchInProgress
        currentPos = us0DataPosition
        global previousTime
        previousTime = None

#        await getStartLaunchByte(fileRequest)

        while readFileFlag:
            if len(fileHandlersList[fileRequest]) == 0:
                    fileHandler.close()
                    readFileFlag = False
                    #print(f"closing {fileRequest} thread")
                    del fileHandlersList[fileRequest]
                    continue
#            currentSize = os.path.getsize(us0Name)
#            currentSize = os.stat(us0Name).st_size
            currentSize = os.fstat(fileHandler.fileno()).st_size
            global startLaunchByte
#            if (startLaunchByte == -1):
            currentPos = fileHandler.tell()
#            else:
#            currentPos = startLaunchByte
            blockSize = currentSize - currentPos
            print("Current position: " + str(currentPos) + ", current size: "+str(currentSize))
            print('launchInProgress = ', launchInProgress)
#            if currentPos == currentSize:
            if blockSize == 0:
                await asyncio.sleep(0.5)
                continue
#            if currentPos < currentSize:
            if blockSize > 0:
                print("Normal read")
                newData = fileHandler.read(blockSize)
                #print(newData)
                global needClearData
                global previousTime
                if (not needClearData):
                    dataMessage = await decodeData1(newData, paramList, previousTime)
                else:
                    print("Normal read")
                    print("****************************\nКонтакт подъема\n***************************")

                    dataMessage = {}

                    dataMessage['timeZeroing'] = []
                    if launchInProgress:
                        dataMessage['timeZeroing'].append(False)
                    else:
                        dataMessage['timeZeroing'].append(True)

                    dataMessage['reloadFile'] = []

                    dataMessage['reloadFile'].append(False)
                    dataMessage['skippedMessage'] = []
                    dataMessage['skippedMessage'].append(False)
                    dataMessage = json.dumps(dataMessage)
                    needClearData = False

                #print(dataMessage)
#            elif currentPos > currentSize:
            elif blockSize < 0:
                print("****************************\nreload data\n***************************")
                fileHandler.close()
                fileHandler = open(us0Name, 'rb')
                dataMessage = {}
                dataMessage['reloadFile'] = []
                dataMessage['reloadFile'].append(True)
                dataMessage['timeZeroing'] = []
                dataMessage['timeZeroing'].append(False)
                dataMessage['skippedMessage'] = []
                dataMessage['skippedMessage'].append(False)
                dataMessage = json.dumps(dataMessage)
                if us0DataPosition >= currentSize: # странная ситуация, фактически пришел другой файл, т.к. меньше паспортов. Лучше переподключиться.
                    print("Passport position: "+str(us0DataPosition)+"\nCurrent size (smaller when passport size):"+str(currentSize))
                    fileHandler.seek(currentSize)
                else:
                    print("Passport position: "+str(us0DataPosition)+"\nCurrent size (bigger when passport size):"+str(currentSize))
                    fileHandler.seek(us0DataPosition) # возможно, тут тоже лучше переподключаться или вообще перезагрузить страницу?
#            websockets.broadcast(fileHandlersList[fileRequest],dataMessage)

                global previousTime
                previousTime = None
            for client in fileHandlersList[fileRequest]:
#                print('dataMessage  = ',dataMessage)
                await client.send(dataMessage)
                print("sended to "+str(client))

                logMessageWSSend('Message: ' + str(dataMessage) + '\n')
#            await asyncio.sleep(0.5)
        #ToDo: если файл обнулился, разослать всем пользователям на файл запрос на переподключение, удалить их из списка и закрыть поток
        #if us0DataPosition > currentSize:
        #    print("Us0 file damaged, unable to read: "+fileRequest)

async def decodeData1(chunk, paramIndexes, previousTime):
    paramDic = {}
    prevIndex = -1
#    f = open("\logfile"+str("-" if previousTime is None else round(previousTime,3))+".log","w")
#    f.write("Previous time is "+str(previousTime)+"\n")
    for i in range(int(len(chunk)/6)):
        indexValueHandler = chunk[0+i*6 : 2+i*6]
        paramValueHandler = chunk[2+i*6 : 6+i*6]

        indexValue = struct.unpack('H', indexValueHandler)[0]
#        f.write("Index: "+str(indexValue))
        #print("index: "+str(indexValue))
        if indexValue not in paramIndexes.keys():
#            f.write(" Not in id list, pass \n")
            continue
        if (indexValue != 0) and (0 not in paramDic):
            if previousTime is None:			#если еще не было метки времени, то не добавлять параметры
#                f.write(" No time,  no previous time, pass \n")
                continue
            else:
                paramDic[0] = [previousTime]
#                f.write(" Create an array for time with previous time value \n")

        if indexValue == prevIndex: # удаляем дубли
#            f.write(" Remove previous entrance of the same index, mostly for time entrances without records \n")
            paramDic[indexValue].pop(len(paramDic[indexValue])-1)
        prevIndex = indexValue
        #indexes.append(indexValue)

            #print(indexValue)
#        f.write(" Add record for index according to its type\n")
        if paramIndexes[indexValue] == 0:
            paramValue = struct.unpack('f', paramValueHandler)[0]
        elif paramIndexes[indexValue] == 6:
            paramValue = struct.unpack('I', paramValueHandler)[0]
        elif paramIndexes[indexValue] == 1:
            paramValue = struct.unpack('i', paramValueHandler)[0]
        elif paramIndexes[indexValue] == 3:
            paramValue = struct.unpack('f', paramValueHandler)[0]

        if indexValue not in paramDic:
            paramDic[indexValue] = []
            if indexValue!=0 and len(paramDic[0])>1:
                paramDic[indexValue] = [None for i in range(len(paramDic[0])-2)]
#                f.write(" adjust new array to time array size \n")
#                f.write("  \n")
        paramDic[indexValue].append(paramValue)
#        f.write(" Array for " + str(indexValue) + ":"+ str(paramDic[indexValue])+"\n")

        if indexValue == 0:                                  #Параметр с метками времени
            #проверяем пропущенные измерения
            for key, value in paramDic.items():
                if key == 0:
                    continue
                if len(value) < len(paramDic[0])-1:
                    paramDic[key].append(paramDic[key][-1])
#                    f.write(" Add previous value to Array for " + str(key) + ":"+ str(paramDic[key])+"\n")
            #paramDic[indexValue].append(paramValue)

        if indexValue == startLaunchIndex:
            global launchInProgress
            global currentPos
            launchInProgress = True
            global needClearData
            needClearData = True
            global startLaunchByte
            startLaunchByte = currentPos

    #повторно для последнего блока проверяем пропущенные измерения
    for key, value in paramDic.items():
        if key == 0:
            continue
        if len(value) < len(paramDic[0]):
            paramDic[key].append(paramDic[key][-1])
#            f.write(" Add previous value to Array for " + str(key) + ":"+ str(paramDic[key]))

    if 0 in paramDic:
        #print('paramDic:', paramDic)
        previousTime = paramDic[0][-1]
        #print('previousTime:', previousTime);

    paramDic['timeZeroing'] = []
    paramDic['timeZeroing'].append(False)
    paramDic['reloadFile'] = []
    paramDic['reloadFile'].append(False)
    paramDic['skippedMessage'] = []
    paramDic['skippedMessage'].append(False)

#    if paramDic.get(0) is None:
#        paramDic[0] = []
#        paramDic[0].append(0)

    paramDicStr = json.dumps(paramDic)
#    f.close()
    #print(indexes)
    return paramDicStr #если ни одной метки времени не было будет неправильно


async def startUs0Server():
    print("Starting webSocket listener")
    global WSIp
    global WSPort
    async with serve(handleConnection, WSIp, WSPort, max_size=100000000):
        await asyncio.Future()


async def readBytesSkippedByClient(filePath, skippedBytes):
    with open(file_path, 'rb') as file:
        skippedBytes = await asyncio.to_thread(file.read, skippedBytes)
        return skippedBytes


def choosingSeansFiles(request):
    config = configparser.ConfigParser()
    config.read(settings.BASE_DIR + '/apps/static/config.cfg', encoding='cp866')

    global seansTxtDir
    global parUs0Dir
    seansTxtDir = config.get('Directories', 'seansTxtDir')
    parUs0Dir = config.get('Directories', 'parUs0Dir')

    seansDirFiles = os.listdir(seansTxtDir)
    parUs0DirFiles = os.listdir(parUs0Dir)

    seansDirFiles = []
    parUs0DirFiles = []

    entries = os.scandir(seansTxtDir)
    for entry in entries:
        seansDirFiles.append(entry.name)
    entries = os.scandir(parUs0Dir)
    for entry in entries:
        parUs0DirFiles.append(entry.name)

    print ('seansDirFiles: ', seansDirFiles)
    print ('parUs0DirFiles: ', parUs0DirFiles)

    seansFiles = []
    parUs0Files = []


    encoding = 'cp866'
    for file in seansDirFiles:
        if file.endswith('.txt'):
            seansFiles.append(file)
    for file in parUs0DirFiles:
        if file.endswith('.us0'):
            parUs0Files.append(file)

    print('seansFiles = ', seansFiles)
    print('parUs0Files = ', parUs0Files)

    renderVariables = {'seansFiles' : seansFiles,
                       'parUs0Files' : parUs0Files,
    }

    return render(request, 'choosing_seans_files.html', renderVariables)

def decryptHeaderAndPassportsUs0(request):

    if request.method == 'POST':

        global seansTxtDir
        global parUs0Dir
        print (seansTxtDir+"!!!!"+parUs0Dir)
# edited!
        '''        config = configparser.ConfigParser()
        config.read(settings.BASE_DIR + '/t_us/static/t_us/config.cfg')

        seansTxtDir = config.get('Directories', 'seansTxtDir')
        parUs0Dir = config.get('Directories', 'parUs0Dir')
        '''
# edited
        savedSeansFileUrl = seansTxtDir + '/' + request.POST['seansTxtFile']
        savedUs0FileUrl = parUs0Dir + '/' + request.POST['parUs0File']
        print(savedSeansFileUrl)
#        assert False
        #Работа с файлом seans.txt
        with open(savedSeansFileUrl, encoding='cp866') as seansFile:
            words = []
            for line in seansFile:
                if len(words) == 0:
                    print(re.split('Дата пуска:|Время старта:|ДМВ', line))
                    words.append(re.split('Дата пуска:|Время старта:|ДМВ', line))
                    words[0][1] = re.split('года', words[0][1], 1)[0]
                    for i in range(len(words[0])):
                        words[0][i] = words[0][i].strip()
                else:
                    words.append(re.findall(r'\S+', line))

            print(words)
            headerSeans = []

            headerSeans.append(words[0][0])
            headerSeans.append(words[0][1])
            headerSeans.append(words[0][2])
            headerSeans.append(words[0][3])
            print(headerSeans)

            numberOfScreens = words[1][0]
            colorUpperGraph = words[1][1]
            colorLowerGraph = words[1][2]

            numberOfParamsTop = []
            numberOfParamsBottom = []
            for i in range(int(numberOfScreens)):
                numberOfParamsTop.append(words[2+i][0])
                numberOfParamsBottom.append(words[2+i][1])

#            paramsAmount = []    #Отслеживаемые параметры (не разовые ивенты)
#            paramsAmount.append(int(words[2][0]))
#            paramsAmount.append(int(words[2][1]))

            headerSeansJson = json.dumps(headerSeans)
            numberOfParamsTopJson = json.dumps(numberOfParamsTop)
            numberOfParamsBottomJson = json.dumps(numberOfParamsBottom)

            for element in numberOfParamsTop:
                indexElement = numberOfParamsTop.index(element)
                numberOfParamsTop[indexElement] = int(element)
            for element in numberOfParamsBottom:
                indexElement = numberOfParamsBottom.index(element)
                numberOfParamsBottom[indexElement] = int(element)

            numberOfParams = sum(numberOfParamsBottom) + sum(numberOfParamsTop)

            indentParams = [0]
            totalIndent = 0
            for i in range(2*len(numberOfParamsBottom) - 1):
                if i % 2 == 1:
                    totalIndent = totalIndent + numberOfParamsBottom[i//2]
                else:
                    totalIndent = totalIndent + numberOfParamsTop[i//2]
                indentParams.append(totalIndent)
#            print(indentParams)

#            for i in range(int(numberOfScreens)):
#                numberOfParamsTop[i]

#            paramsAmountJson = json.dumps(paramsAmount)

            seansObjectShortName = []
            objectA0 = []
            objectA1 = []
            objectColour = []
            seansObjectName = []
            objectMeasureUnit = []

            for i in range(numberOfParams):
                seansObjectShortName.append(words[2+len(numberOfParamsTop)+i][0])
                objectA0.append(words[2+len(numberOfParamsTop)+i][1])
                objectA1.append(words[2+len(numberOfParamsTop)+i][2])
                objectColour.append(words[2+len(numberOfParamsTop)+i][3])
                seansObjectName.append(words[2+len(numberOfParamsTop)+i][4])
                objectMeasureUnit.append(words[2+len(numberOfParamsTop)+i][5])


            #Замена "_" на пробелы
            for name in seansObjectName:
                index = seansObjectName.index(name)
                name = name.replace('_', ' ')
                seansObjectName[index] = name

            numLaunchEvents = int(words[3+numberOfParamsTop[0]][0])

            seansObjectShortNameJson = json.dumps(seansObjectShortName)
            objectA0Json = json.dumps(objectA0)
            objectA1Json = json.dumps(objectA1)
            objectColourJson = json.dumps(objectColour)
            seansObjectNameJson = json.dumps(seansObjectName)
            objectMeasureUnitJson = json.dumps(objectMeasureUnit)

            eventCode = []
            eventTime = []
            eventNumbers = []
            eventName = []

            for i in range(numLaunchEvents):
                eventCode.append(words[4+numberOfParams+i][0])
                eventTime.append(words[4+numberOfParams+i][1])
                eventNumbers.append(words[4+numberOfParams+i][2] + ' ' +  words[4+numberOfParams+i][3])
                eventName.append(words[4+numberOfParams+i][4])

            #Замена "_" на пробелы
            for name in eventName:
                index = eventName.index(name)
                name = name.replace('_', ' ')
                eventName[index] = name

            eventCodeJson = json.dumps(eventCode)
            eventTimeJson = json.dumps(eventTime)
            eventNumbersJson = json.dumps(eventNumbers)
            eventNameJson = json.dumps(eventName)


        #Работа с файлом us0
#            uploadedFileHandler = request.FILES['uploadedUs0File']
        with open (savedUs0FileUrl, 'rb') as fileHandler:
            with open(os.path.join(settings.MEDIA_ROOT,'us0FileHandler.txt'), 'w+') as destination:

                headerChunk = fileHandler.read(40)

                us0Header = headerChunk[:4]              #символьная строка 'УС0'
                productName = headerChunk[4:12]          #символьная строка
                testName = headerChunk[12:20]            #символьная строка
                testDate = headerChunk[20:28]            #символьная строка
                startTime = headerChunk[28:32]           #число с плавающей точкой
                endTime = headerChunk[32:36]             #число с плавающей точкой
                passportQuantity = headerChunk[36:38]    #целое число
                fileType = headerChunk[38:39]            #целое число
                commentSize = headerChunk[39:40]         #целое число

                us0Header = us0Header.decode('ibm866')
                productName = productName.decode('ibm866')
                testName = testName.decode('ibm866')
                testDate = testDate.decode('ibm866')
                startTime = struct.unpack('f', startTime)
                endTime = struct.unpack('f', endTime)
                passportQuantity = struct.unpack('H', passportQuantity)[0]
                fileType = struct.unpack('b', fileType)
                commentSize = struct.unpack('b', commentSize)

                global bytesHeaderPassport
                headerPassportLenght = 40 + commentSize[0] + 32 * passportQuantity
                bytesHeaderPassport = headerPassportLenght
                print('headerPassportLenght = ', headerPassportLenght)

                global lastFileSize
                lastFileSize = headerPassportLenght
                print('lastFileSize = ', lastFileSize)

                if commentSize[0] == 0:
                        comment = 'Отсутствует'
                else:
                    commentDt = fileHandler.read(4)
                    commentDt = struct.unpack('f',commentDt)
                    if commentSize[0] > 4:
                        commentText = fileHandler.read(commentSize[0] - 4)
                        commentText = commentText.decode('ibm866')
                    else:
                        commentText = ''
                        comment = str(commentDt[0]) + commentText

                objectName = []
                objectIndex = []
                objectFormat = []
                objectType = []
                A0 = []
                A1 = []
                paramDimension = []

                for i in range(passportQuantity):

                    passportChunk = fileHandler.read(32)

                    objectNameBuffer = passportChunk[:12]
                    objectIndexBuffer = passportChunk[12:14]
                    objectFormatBuffer = passportChunk[14:15]
                    objectTypeBuffer = passportChunk[15:16]
                    A0Buffer = passportChunk[16:20]
                    A1Buffer = passportChunk[20:24]
                    paramDimensionBuffer = passportChunk[24:32]

                    objectNameBuffer = bytes(filter(lambda x: x != 0, objectNameBuffer))

                    objectName.append(objectNameBuffer.decode('ibm866'))
                    objectIndex.append(struct.unpack('H', objectIndexBuffer)[0])
                    objectFormat.append(struct.unpack('B', objectFormatBuffer))
                    objectType.append(struct.unpack('B', objectTypeBuffer)[0])
                    A0.append(struct.unpack('f', A0Buffer))
                    A1.append(struct.unpack('f', A1Buffer))
                    paramDimension.append(paramDimensionBuffer.decode('ibm866'))

                    objectName[i] = objectName[i].replace(' ', '')

                objectNameJson = json.dumps(objectName, ensure_ascii = False)
                objectIndexJson = json.dumps(objectIndex)
                objectFormatJson = json.dumps(objectFormat)
                objectTypeJson = json.dumps(objectType)
                A0Json = json.dumps(A0)
                A1Json = json.dumps(A1)
                paramDimensionJson = json.dumps(paramDimension)
#                print(objectName)
#                print(objectIndex)                
                #Выборка списка параметров из файла seans.txt:

                seansParamNumbers = []                                      # Порядковые номера индексов в массиве индексов
                seansEventNumbers = []                                      # (в качестве ключа - сокращенное имя параметра)
                seansParamIndexes = []
                global seansEventIndexes

                for param in seansObjectShortName:
#! edited
                    if param in objectName:
# edited
                        seansParamNumbers.append(objectName.index(param))
                for param in eventCode:
                    if param in objectName:
                        seansEventNumbers.append(objectName.index(param))


#                for param in seansObjectShortName:
#                    seansNumbers.append([i for i, word in enumerate(objectName) if param in word][0])

                for i in seansParamNumbers:
                    seansParamIndexes.append(objectIndex[i])

                for i in seansEventNumbers:
                    seansEventIndexes.append(int(objectIndex[i]))
                #print("seansEventIndexes: " + str(seansEventIndexes))

                global startLaunchIndex
                startLaunchIndex = seansEventIndexes[0]

                seansParamIndexesJson = json.dumps(seansParamIndexes)
                seansEventIndexesJson = json.dumps(seansEventIndexes)

                #Динамическое чтение файла с примонтированного диска

                global checkingSizeLoop
                global stopCheckingFlag
#                global us0FileSize
                stopCheckingFlag = False

                global managerIsActive
                print("ManagerIsActive: "+str(managerIsActive))
                if not managerIsActive:
#                    def serverStart():
                    webServerLoop = asyncio.new_event_loop()
                    asyncio.set_event_loop(webServerLoop)
#                    webServerLoop.run_until_complete(startUs0Server())                    
#                    conManager = threading.Thread(target =serverStart, args=())#, daemon=True)
                    conManager = threading.Thread(target = webServerLoop.run_until_complete, args=(startUs0Server(),))#, daemon=True)                    
                    conManager.start()
                    #conManager.join()
                    managerIsActive = True;


    #WSIp =  settings.WS_IP
    #WSPort = settings.WS_PORT


    renderVariables = {'us0Header' : us0Header,
                       'productName' : productName,
                       'testName' : testName,
                       'testDate' : testDate,
                       'startTime' : startTime[0],
                       'endTime' : endTime[0],
                       'passportQuantity' : passportQuantity,
                       'fileType' : fileType[0],
                       'commentSize' : commentSize[0],
                       'comment' : comment,
                       'objectNameJson' : objectNameJson,
                       'objectIndexJson' : objectIndexJson,
                       'objectFormatJson' : objectFormatJson,
                       'objectTypeJson' : objectTypeJson,
                       'A0Json' : A0Json,
                       'A1Json' : A1Json,
                       'paramDimensionJson' : paramDimensionJson,
                       'savedSeansFileUrl' : savedSeansFileUrl,
                       'words' : words,
                       'headerSeans' : headerSeans,
                       'numberOfScreens' : numberOfScreens,
                       'colorUpperGraph' : colorUpperGraph,
                       'colorLowerGraph' : colorLowerGraph,
                       'seansObjectShortName' : seansObjectShortName,
                       'objectA0' : objectA0,
                       'objectA1' : objectA1,
                       'objectColour' : objectColour,
                       'seansObjectName' : seansObjectName,
                       'objectMeasureUnit' : objectMeasureUnit,
                       'eventCode' : eventCode,
                       'eventTime' : eventTime,
                       'eventNumbers' : eventNumbers,
                       'eventName' : eventName,
                       'headerSeansJson' : headerSeansJson,
                       'numberOfParamsTopJson' : numberOfParamsTopJson,
                       'numberOfParamsBottomJson' : numberOfParamsBottomJson,
                       'seansObjectShortNameJson' : seansObjectShortNameJson,
                       'objectA0Json' : objectA0Json,
                       'objectA1Json' : objectA1Json,
                       'objectColourJson' : objectColourJson,
                       'seansObjectNameJson' : seansObjectNameJson,
                       'objectMeasureUnitJson' : objectMeasureUnitJson,
                       'eventCodeJson' : eventCodeJson,
                       'eventTimeJson' : eventTimeJson,
                       'eventNumbersJson' : eventNumbersJson,
                       'eventNameJson' : eventNameJson,
                       'seansParamIndexesJson' : seansParamIndexesJson,
                       'seansEventIndexesJson' : seansEventIndexesJson,
                       'seansEventNumbers' : seansEventNumbers,
                       'WSIp' : WSIp,
                       'WSPort' : WSPort,
                       'seansFileName': request.POST['seansTxtFile'],
                       'sessFileName': request.POST['parUs0File'],
                       'MEDIA_URL': settings.MEDIA_ROOT,
    }
    print("started...")

    return render(request, 'stream_coords_simulator.html', renderVariables)

def startPage(request):
    return render(request, 'start_page.html')

def stopCheckingThread(request):
    print('\033[91mChecking us0 file size stopped\033[O')
    global stopCheckingFlag
    stopCheckingFlag = True
#    for thread in threading.enumerate():
#        if thread.name == 'checkingUs0FileSizeThread':
#            thread.stop()
    return HttpResponse(status=200)

def startLaunch(request):
    print('\033[91mLaunch has started\033[O')
    global launchInProgress
    launchInProgress = True
    return HttpResponse(status=200)

def restartLaunch(request):
    print('\033[91mLaunch has restarted\033[O')
    global launchInProgress
    global startLaunchByte
    launchInProgress = False
    startLaunchByte = -1
    return HttpResponse(status=200)
