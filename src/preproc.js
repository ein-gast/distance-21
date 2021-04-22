var readline = require('readline');
var rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on('line', function(line){
    if(line.indexOf('@remove')==-1){
        console.log(line);
    }
})