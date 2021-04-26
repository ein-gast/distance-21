var readline = require('readline');
var rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
});

var no = 0;
rl.on('line', function (line) {
    if (!no) {
        line = firstline(line)
    }
    no++;
    process.stdout.write(line);
})

function firstline(line) {
    var parts = line.split(';');
    parts[0] = compactvars(parts[0]);
    return parts.join(';');
}

function compactvars(text) {
    // initial "var"
    text = text.replace(/^var\s/, '');

    // declarations without initialization ( a,b,c,d, ...)

    var t0 = text;
    while (true) {
        text = text.replace(/^([a-zA-Z_]\,?)+/, '$1');
        if (t0 === text) break;
        t0 = text;
    }

    // inited with zero (a=0,s=0,d=0)
    var zeroes = text.match(/[a-zA-Z_]=0\,/g)
    text = text.replace(/[a-zA-Z_]=0\,/g, '')
    text = zeroes.map(def => def.replace('=0,', '=')).join('') + '0,' + text;
    
    return text
}