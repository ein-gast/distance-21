let fs = require('fs');
let path = require('path');

let filenameIn = process.argv[2];
let partSize = 1 * process.argv[3];

if (filenameIn === undefined) {
  process.stdout.write("Usage: node particize.js [html_file] [chunk_size]\n");
  process.exit(1);
}
let fileNamePrefix = filenameIn.substr(0, filenameIn.lastIndexOf("."))
let fileNameSuffix = filenameIn.substr(filenameIn.lastIndexOf(".") + 1)
let fileNameQRCommand = fileNamePrefix + ".sh";
let fileNamePrinForm = fileNamePrefix + "-print.html";
let data = "" + fs.readFileSync(filenameIn);

process.stdout.write("FILENAME=" + filenameIn + "\n");
process.stdout.write("DATA_LEN=" + data.length + "\n");
process.stdout.write("PART_LEN=" + partSize + "\n");

// P1/10R:
let partsCount = Math.ceil(data.length / partSize);
let partRealSize = Math.ceil(data.length / partsCount);
let randomLetter = getRandomLetter();
let qrCommand = [];
let printPage = [];
process.stdout.write("P_COUNT=" + partsCount + "\n");
process.stdout.write("P_SIZE=" + partRealSize + "\n");

if (partsCount === 1) {
  let fileName = `${fileNamePrefix}.${partsCount}.${fileNameSuffix}`;
  let fileNameQR = `${fileNamePrefix}.${partsCount}.png`;
  fs.writeFileSync(fileName, partText);
  qrCommand.push(`npx qrcode -o ${fileNameQR} < ${fileName}`)
} else {
  for (let partNo = 1; partNo <= partsCount; partNo++) {
    let partText = data.substr((partNo - 1) * partRealSize, partRealSize);
    let partPrefix = `P${partNo}/${partsCount}${randomLetter}:`;
    let fileName = `${fileNamePrefix}.${partNo}.${fileNameSuffix}`;
    let fileNameQR = `${fileNamePrefix}.${partNo}.png`;
    let baseName = path.basename(fileNameQR)
    let indicator = "";
    for(let i=1; i<=partsCount; i++) {
      indicator += (i===partNo)?"[X]":"[_]";
    }
    process.stdout.write("FILE_PART=" + fileName + "\n");
    fs.writeFileSync(fileName, partPrefix + partText);
    qrCommand.push(`npx qrcode -o ${fileNameQR} < ${fileName}`)
    printPage.push(`<div class="page"><img class="data" src="${baseName}"><div>${indicator}</div></div>`)
  }
}
fs.writeFileSync(fileNameQRCommand, qrCommand.join("\n"));
fs.writeFileSync(fileNamePrinForm, printTemplate().replace('%PAGES%', printPage.join("\n")));

function getRandomLetter() {
  let A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  return A.substr(Math.floor(Math.random() * A.length), 1)
}

function printTemplate() {
  return `<!doctype html>
<html>
<head>
    <style>
            img.data {
                width: 15.5cm;
                height: 15.5cm;
                display: inline-block;
            }

            .page {
              display: flex;
              flex-direction: column;
              justify-content: center;
              align-items: center;
              height: 25cm;
              page-break-after: always;
              background-image: url('data:imag/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIQAAACEAQMAAABrihHkAAAABlBMVEUAAAD///+l2Z/dAAAAuklEQVRIx+3WMXIcMQwF0b5B3/+W/wbtYLySV4GrZqhwyexlHwRQpB9nfORdALcl4IFYzqF1JKim4qkA/Iq0jqVk/ch+XwBV39/ivlRR86037ovgAMET2QqJtRMRRRabBzJdqL0q/0wSBg45Ebes2l5JnwnX3fjO/kRsW4gdScAV9tUbj6RKmdGJAOZU/5md+/J3crOvij0TlF07qUMRnV8b+7m01TySulpgdCJXxLm97brb8vkV/Ef+AAILgOR2UZolAAAAAElFTkSuQmCC');
              background-repeat: no-repeat;
              background-position: left bottom;
              color-adjust: exact !important;
              font-size: 0.8cm;
              font-weight: bold;
              font-family: monospace;              
            }
    </style>
</head>

<body>
%PAGES%
</body>

</html>`;
}
