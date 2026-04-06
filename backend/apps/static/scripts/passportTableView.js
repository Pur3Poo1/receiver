console.log('passportTableView script started');

        var passportTableBody = document.getElementById('passportTable');

        for (var passportNumber = 0; passportNumber < objectName.length; passportNumber++) {
            var row = document.createElement('tr');

            var objectNameCell = document.createElement('td');
            var objectIndexCell = document.createElement('td');
            var objectFormatCell = document.createElement('td');
            var objectTypeCell = document.createElement('td');
            var A0Cell = document.createElement('td');
            var A1Cell = document.createElement('td');
            var paramDimensionCell = document.createElement('td');

            objectNameCell.innerText = objectName[passportNumber].toString().replace(/\u0000/g, '');
            objectIndexCell.innerText = objectIndex[passportNumber];
            objectFormatCell.innerText = objectFormat[passportNumber];
            objectTypeCell.innerText = objectType[passportNumber];
            A0Cell.innerText = A0[passportNumber];
            A1Cell.innerText = A1[passportNumber];
            paramDimensionCell.innerText = paramDimension[passportNumber].toString().replace(/\u0000/g, '');

            row.appendChild(objectNameCell);
            row.appendChild(objectIndexCell);
            row.appendChild(objectFormatCell);
            row.appendChild(objectTypeCell);
            row.appendChild(A0Cell);
            row.appendChild(A1Cell);
            row.appendChild(paramDimensionCell);

            passportTableBody.appendChild(row);
        }
//           console.log(objectName[0])
        console.log('passportTableView script finished')
