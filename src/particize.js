
let fs = require('fs');

let filenameIn = process.argv[2];
let partSize = 1024;

if (filenameIn === undefined) {
  process.stdout.write("Help\n");
  process.exit(1);
}
let fileNamePrefix = filenameIn.substr(0, filenameIn.lastIndexOf("."))
let fileNameSuffix = filenameIn.substr(filenameIn.lastIndexOf(".") + 1)
let fileNameQRCommand = fileNamePrefix + ".sh";
let data = "" + fs.readFileSync(filenameIn);

process.stdout.write("FILENAME=" + filenameIn + "\n");
process.stdout.write("DATA_LEN=" + data.length + "\n");

// P1/10R:
let partsCount = Math.ceil(data.length / partSize);
let partRealSize = Math.ceil(data.length / partsCount);
let randomLetter = getRandomLetter();
let qrCommand = [];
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
    process.stdout.write("FILE_PART=" + fileName + "\n");
    fs.writeFileSync(fileName, partPrefix + partText);
    qrCommand.push(`npx qrcode -o ${fileNameQR} < ${fileName}`)
  }
}
fs.writeFileSync(fileNameQRCommand, qrCommand.join("\n"));

function getRandomLetter() {
  let A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  return A.substr(Math.floor(Math.random() * A.length), 1)
}
