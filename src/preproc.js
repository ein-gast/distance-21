
var readline = require('readline');
var rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on('line', function (line) {
  if (line.indexOf('@remove') !== -1) {
    //debug strings
    return;
  }
  if (line.match(/^\s*\/\//) !== null && line.indexOf('@') === -1) {
    //comments
    return;
  }
  process.stdout.write(line);
  process.stdout.write("\n");
})