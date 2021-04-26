//2764
//==@static=======================================================================
var S = 200, S2 = S / 2,// screen size
    GroundSZ = 40, // ground block size
    $ = Math,
    _Int = $.round, // shortcut
    _Rnd = $.random, // shortcut
    _Abs = $.abs, // shortcut
    _D = document, // shortcut
    _C = _D.getElementById("c"),
    ctx = _C.getContext("2d", { alpha: 0 }),
    im = ctx.getImageData(0, 0, S, _C.width = _C.height = S),
    _PIXELS = im.data, // pixels    
    r, g, b,/* a = 255,*/ // pencil color
    drawPixel = drawCPixel, // drawPixel method
    // _, // byte offset @remove
    SNOW = [], // [x,y]
    //PARTICLES = [], // particles [x,y,vx,vy,z] 0,1,2,3,4
    TEXTURE = [],//new Float32Array(S * S), // random texture
    LIGHTMAP = [], // xy light map (light texture)
    CACHE_DIST_VALUE = [],//new Float32Array(S * S), // precomputed f(a,b) = 1/(a^2+b^2)

    // GLOBAL (!) state variables
    FIELD = [], // ground map, 0 - hole,  1 - ground, 2 - hill
    ENEMIES = [], // [x,y, algo]
    BULLETS = [], // [x,y]
    EXPLOSIONS = [], // [x,y, phase]...
    LIGHTS = [], // [x,y] lights
    PV, // player vertical velocity
    tp = 0, // previous time
    //T, // current time delta 
    //PlayerScore, BestScore = 0, BestDist = 0,
    PlayerDist,  // player position in field
    PlayerSY, // vertical player postition on screen
    PlayerSX = S / 4, // fixed horisontal position on screen
    PlayerShotDelay = 0,
    PlayerJumpDelay = 0,

    // algorithm variants
    // enemyDraw = enemyDraw1,
    //enemyDraw = enemyDraw2,
    //symbol = symbol1,
    //symbol = symbol2,
    //symbol = symbol3,

    // is player on floor
    MANY = 900 // "большое" целое
    // COLORS
    // [r, g, b] = [200, 200, 200]; // score font
    // [r, g, b] = [200, 100, 100]; // hiscore font
    // [r, g, b] = [ 90,  90,  90]; // ground 
    // [r, g, b] = [ 20,  20, 200]; // bullets
    // [r, g, b] = [200, 100, 100]; // +explosions (lightred)
    // [r, g, b] = [100, 100, 80]; // bird middle
    // [r, g, b] = [ 10, 100, 10]; // bird triangle
    // [r, g, b] = [ 90,   0,  0]; // +bllody red background
    //,isIn=(x, y) =>x > 0 && y > 0 && x < S && y < S
    ;

//==@movable=======================================================================
// bind input
_C.style = "height:95vmin;image-rendering:crisp-edges;image-rendering:pixelated;";
//==@movable=======================================================================
// _I = _D.getElementById("f");
// _I.src = "data:image/gif;base64,R0lGODlhHgAFAKEAAAAAAP///wAAAAAAACH5BAEKAAAALAAAAAAeAAUAAAIcjGGpqO2BQJznTFlhxYm9/VCQRHEMJlqh13BKAQA7";
["key", "mouse"].map(e => _D.addEventListener(e + "down", onPlayerAction));

//precompute functions
for (y = S; y--;) {
    for (x = S; x--;) {
        CACHE_DIST_VALUE[offset(x, y)] = x + y ? 1 / (y * y + x * x) : MANY/*<- +inf if x=0 or y=0 :)*/;
        TEXTURE[offset(x, y)] = (1 + _Rnd()) * (/* fade */.5 - 2 * (y / S - .5) * (y / S - .5));
        if (x < 51 && y < 51) LIGHTMAP[offset(x, y)] = [0, 0, 0];
    }
}
//snow seed
for (x = S2; x--;
    SNOW[x] =
    [
        S * _Rnd(), // x
        S * _Rnd(), // y
        S * _Rnd(),  // z
        .5 + _Rnd() / 2,  // vx
        .5 + _Rnd() / 2,  // vy
    ]
);
// go
init();
processFrame(0);
//==@movable=======================================================================
function getFloorHeight() { return [MANY, S - 40, S - 60][FIELD[_Int((PlayerDist + PlayerSX) / GroundSZ)]] }
//==@movable=======================================================================
// player action = jump
function onPlayerAction() { (PlayerJumpDelay < 0 && PlayerSY > S2) ? PV = -0.2 : 0 }

//==@movable=======================================================================
function setColor(rr, gg, bb) { r = rr; g = gg; b = bb }
//function setColor(a,b,c) { r = a; g = b; b = c } // psycodelic

//==@movable=======================================================================
//function isOut1(x){return x<0 || x>S }
// is in square yet?
function isIn(x, y) { return x > 0 && y > 0 && x < S && y < S }
//==@movable=======================================================================
function offset(x, y) { return S * (y % S) + (x % S) } //  y* S + x // (S * _Int(P[1]) + _Int(P[0])) // (S * (y % S) + (x % S)),
//function offset4(x, y) { return 4 * offset(x, y) }

//==@movable=======================================================================
var frCount = 0; // @remove
var seconElapsed = 0; // @remove
// draw frame (time milliseconds)
function processFrame(t) {
    T = t - tp
    seconElapsed += T; frCount++;// @remove
    // if (seconElapsed > 100) { console.log(1000 * frCount / seconElapsed); frCount = seconElapsed = 0; }// @remove
    //T = T > 25 ? 25 : T // skiptime limit
    T > 25 && (T = 25); // skiptime limit
    //sh -= T;
    PlayerShotDelay -= T
    PlayerJumpDelay -= T
    LIGHTS = []
    // DRAW START
    if (PlayerSY < S) {
        PlayerDist += T * 0.07
        clearSky();
    } else {
        drawEnd();
    }

    drawSnow(0, S2)
    //
    drawPixel = drawTPixel;
    drawGround();
    drawPixel = drawCPixel;

    //
    PlayerSY < S && drawPlayer(); // вредны ли подсчёты?

    // enemyDraw1()
    enemyDraw2()
    // enemyDraw()

    applyLightmap()

    ////////////////////////////////////////////////////////////////////////////////////
    // drawParticles()
    setColor(20, 200, 20);
    BULLETS = BULLETS.map((bb) => (
        bb[0] += 0.3 * T,
        //drawBox(bb[0], bb[1], 2),
        litLight(0.4, ...bb),
        bb
    )).filter(
        (bb) => isIn(...bb)//bb[0] > 0 && bb[0] < S && bb[1] > 0 && bb[1] < S
    );
    setColor(200, 100, 100);
    EXPLOSIONS = EXPLOSIONS.map(
        (ee) => (
            litLight(ee[2] -= 0.2 * T, ...ee),
            ee
        )

    ).filter(
        ee => ee[2] > 0
    )
    ////////////////////////////////////////////////////////////////////////////////////

    drawSnow(S2, S)
    //

    ////////////////////////////////////////////////////////////////////////////////////
    //computeLightmap()
    LIGHTMAP = LIGHTMAP.map((_, ofs) => computeLight((ofs * 4) % S, (ofs * 4 - (ofs * 4) % S) / S))
    ////////////////////////////////////////////////////////////////////////////////////

    //drawHUD1() // @feature=hud

    // DRAW END
    tp = t
    // drawHUD() // for symbol1 & symbol2
    ctx.putImageData(im, 0, 0);
    //drawHUD3() // symbol3

    //sh > 1000 && document.ddd() // @remove
    // BestDist = BestDist < PlayerDist ? PlayerDist : BestDist;
    // BestScore = BestScore < PlayerScore ? PlayerScore : BestScore;
    requestAnimationFrame(processFrame);
}

//==@movable=======================================================================
function init() {
    //FIELD = []
    ENEMIES = []

    //PlayerScore = 0
    PlayerSY = S2 // vertical player postition 
    PlayerDist = 0 // const
    PV = 0 // player vertical velocity
    //sh = 0, // background shift

    // init level ground    
    for (_ = MANY; _--;) {
        FIELD[_] = (_ < 10) ? 1 : [0, 1, 1, 2][_Int(_Rnd() * 3)];
    }
    console.log(FIELD.join(" ")); // @remove
    // init lightmap
    //computeLightmap();
}

//==@movable=======================================================================
// player (step)
function drawPlayer(_f) {
    _f = getFloorHeight() - 7 // @local
    // acceleration & fall
    PlayerSY += PV * T
    // player on- or below- the floor
    if (PlayerSY > _f /* && PlayerSY - _f < 25*/) {
        PlayerSY = _f;
        PV = 0;
    } else {
        if (PV < 0) {
            // rocket engine
            setColor(220, 220, 80)
            drawTriangle(PlayerSX, PlayerSY + 6, -3)
            litLight(0.05, PlayerSX, PlayerSY + 8)
        }
        PV += 0.0005 * T
    }

    setColor(10, 100, 250)
    // draw body
    //drawSquare(PlayerSX, PlayerSY - 10, 5)
    drawBox(PlayerSX, PlayerSY, 5)
    // draw legs
    drawBox(PlayerSX - 6, PlayerSY + 4, 2)
    drawBox(PlayerSX + 6, PlayerSY + 4, 2)

}
//
//==@movable=======================================================================
// compute light in pixel
function computeLight(x, y, _K, vr = 1, vg = 1, vb = 1) {
    LIGHTS.map((L) => {
        _K = L[2] * 5.0 * CACHE_DIST_VALUE[S * _Abs(x - L[0]) + _Abs(y - L[1])]
        vr += L[3][0] * _K;
        vg += L[3][1] * _K;
        vb += L[3][2] * _K;
    });
    return [vr, vg, vb];
}

//==@movable=======================================================================
// function computeLightmap() {
//     LIGHTMAP = LIGHTMAP.map((_, ofs) => computeLight((ofs * 4) % S, (ofs * 4 - (ofs * 4) % S) / S))
// }

//==@movable=======================================================================
// function getLightmap(x, y) {
//     return LIGHTMAP[S * _Int(y / 4) + _Int(x / 4)];
// }

//==@movable=======================================================================
function applyLightmap(_val, x, y) {
    for (y = S; y--;) {
        for (x = S; x--;) {
            _val = LIGHTMAP[S * _Int(y / 4) + _Int(x / 4)]; //getLightmap(x, y);
            _ = 4*offset(x, y);
            _PIXELS[_] *= _val[0];
            _PIXELS[_ + 1] *= _val[1];
            _PIXELS[_ + 2] *= _val[2];
        }
    }
}

//==@movable=======================================================================
// pixel
function litLight(value, x, y) {
    /*x > 0 && y > 0 && x < S && y < S*/
    isIn(x, y) && LIGHTS.push([_Int(x), _Int(y), value, [r, g, b]])
}

//==@movable=======================================================================
// texel
// function getTexture(u, v) {
//     return TEXTURE[v * S + _Abs(u)]
// }

//==@movable=======================================================================
// clean pixel
function drawCPixel(x, y) {
    x >= 0 && y >= 0 && x < S && y < S && (
        _ = 4*offset(x, y),
        _PIXELS[_] = r,
        _PIXELS[_ + 1] = g,
        _PIXELS[_ + 2] = b
    )
}

//==@movable=======================================================================
// textured pixel
function drawTPixel(x, y, _tex) {
    //_tex = getTexture(_Int(x + PlayerDist) % S, y)
    _tex = TEXTURE[y * S + _Abs(_Int(x + PlayerDist) % S)]
    x >= 0 && y >= 0 && x < S && y < S && (
        _ = 4*offset(x, y),
        _PIXELS[_] = r * _tex,
        _PIXELS[_ + 1] = g * _tex,
        _PIXELS[_ + 2] = b * _tex
        //_PIXELS[_ + 3] = a
    )
}

//==@movable=======================================================================
// horizontal line
function drawHr(y, _x) {
    for (_x = S; _x--; drawPixel(_x, y));
}


//==@movable=======================================================================
// box of size z
function drawBox(x, y, z) {
    var x1 = _Int(x - z), x2 = _Int(x + z),
        y1 = _Int(y - z), y2 = _Int(y + z);
    for (x = x1; x < x2; x++) {
        for (y = y1; y < y2; drawPixel(x, y++));
    }
}

//==@movable=======================================================================
// clear bg
function clearSky(_y) {
    r = g = b = 2;
    for (_y = S; _y >= 0; drawHr(_y--));
}

//==@movable=======================================================================
// triangle at x,y , x>0 - up, z,0 - down
function drawTriangle(x, y, z) {
    var d = z > 0 ? 1 : -1, x0 = _Int(x), y0 = _Int(y), z0 = z;
    z = _Abs(z)
    for (y = y0; y != y0 - z0; y -= d, z--) {
        for (x = x0 - z; x != x0 + z; drawPixel(x++, y));
    }
}
//==@movable=======================================================================
// ground 
function drawGround(_i, _p) {
    setColor(90, 90, 90);
    for (_i = FIELD.length; _i--;
        _Abs(_p = _i * GroundSZ - PlayerDist) < S + GroundSZ &&
        FIELD[_i] &&
        (
            FIELD[_i] == 1 ? drawBox(_p, 180, 20)
                : drawBox(_p, 180, 20) + drawBox(_p, 160, 20)
        )
    );
}

//==@movable=======================================================================
// function drawParticles() {
//     setColor(20, 200, 20);
//     BULLETS = BULLETS.map((bb) => (
//         bb[0] += 0.3 * T,
//         drawBox(bb[0], bb[1], 2),
//         litLight(bb[0], bb[1], 0.4),
//         bb
//     )).filter(
//         (bb) => isIn(bb[0], bb[1])//bb[0] > 0 && bb[0] < S && bb[1] > 0 && bb[1] < S
//     );
//     setColor(200, 100, 100);
//     EXPLOSIONS = EXPLOSIONS.map(
//         (ee) => (
//             litLight(ee[0], ee[1], ee[2] -= 0.2 * T),
//             ee
//         )

//     ).filter(
//         ee => ee[2] > 0
//     )
// }

//==@movable=======================================================================
// draw snow particles
function drawSnow(from, to) {
    SNOW = SNOW.map(
        P => (from > P[2] && P[2] <= to && (
            //_v = getLightmap(P[0], P[1]),//L.IGHTMAP[S * _Int(P[1] / 4) + _Int(P[0] / 4)];

            _v = P[2] * 2,
            _ = 4 * (S * _Int(P[1]) + _Int(P[0])), // offset???
            _PIXELS[_] += _v, //+ _v[0] * 4,
            _PIXELS[_ + 1] += _v, //+ _v[1] * 4,
            _PIXELS[_ + 2] += _v, //+ _v[2] * 4,

            P[0] = P[0] - T * P[2] * 0.001 * P[3],
            P[1] = P[1] + T * P[2] * 0.0005 * P[4],
            P[0] = P[0] < 0 ? S : P[0],
            P[1] = P[1] > S ? 0 : P[1]
        ),
            P)
    )
}


//==@movable=======================================================================
function drawBird(x, y) {
    setColor(100, 100, 80)
    drawBox(x, y, 3)
    setColor(10, 100, 10)
    drawTriangle(x, y + 2, -8)
    drawTriangle(x, y - 2, +8)
}

//==@movable======@feature=hud=================================================================
// print symbol
// function symbol1(index, x, y, _i, F) {
//     // 
//     // FONT =
//     //     "*** ********* ****************" +
//     //     "* *  *  *  ** **  *    ** ** *" +
//     //     "* *  **** *********** * ******" +
//     //     "* *  **    *  *  ** **  * *  *" +
//     //     "***  *******  ********  ******"
//     // ;
//     F =                                   
//         "*** ********* ****************" +   
//         "* *  *  *  ** **  *    ** ** *" +   
//         "* *  **************** * ******" +   
//         "* *  **    *  *  ** **  * *  *" +   
//         "***  *******  ********  ******"    
//         index *= 3;
//     for (_i = 5; _i--;
//         F.charAt(30*_i+index) != " " && drawPixel(x, y + _i),
//         F.charAt(30*_i+index + 1) != " " && drawPixel(x + 1, y + _i),
//         F.charAt(30*_i+index + 2) != " " && drawPixel(x + 2, y + _i)
//     );
// }

//==@movable======@feature=hud=================================================================
// function symbol2(index, x, y, _i, F) {
//     F =
//         "100" +
//         "8 8" +
//         "8 8" +
//         "8 8" +
//         "808" +

//         " 90" +
//         "  8" +
//         "  8" +
//         "  8" +
//         "  8" +

//         "200" +
//         "  8" +
//         "888" +
//         "8  " +
//         "888" +

//         "300" +
//         "  8" +
//         " 20" +
//         "  8" +
//         "888" +

//         "8 8" +
//         "8 8" +
//         "888" +
//         "  8" +
//         "  8" +

//         "888" +
//         "8  " +
//         "888" +
//         "  8" +
//         "888" +

//         "888" +
//         "8  " +
//         "888" +
//         "8 8" +
//         "888" +

//         "888" +
//         "  8" +
//         " 8 " +
//         "8  " +
//         "8  " +

//         "888" +
//         "8 8" +
//         "888" +
//         "8 8" +
//         "888" +

//         "888" +
//         "8 8" +
//         "888" +
//         "  8" +
//         "888",

//         index *= 15;
//     for (_i = 5; _i--;
//         F.charAt(index + 3 * _i) != " " && drawPixel(x, y + _i),
//         F.charAt(index + 3 * _i + 1) != " " && drawPixel(x + 1, y + _i),
//         F.charAt(index + 3 * _i + 2) != " " && drawPixel(x + 2, y + _i)
//     );
// }

// //==@movable===@feature=hud====================================================================
// function symbol3(index, x, y) {
//     ctx.drawImage(_I, index * 3, 0, 3, 5, x, y, 3, 5)
// }

// //==@movable===@feature=hud====================================================================
// function drawHUD(_index, _data, _char) {
//     setColor(200, 100, 100)
//     for (_data of [[4, 4, BestScore], [S2, 4, _Int(BestDist)], [4, 11, PlayerScore], [S2, 11, _Int(PlayerDist)]]) {
//         _index = 0
//         for (_char of "" + _data[2]) {
//             symbol(1 * _char, _data[0] + _index++ * 4, _data[1]);
//         }
//         b++ % 2 && (b = g = r)
//     }
// }

// //==@movable===@feature=hud====================================================================
// function drawHUD3(_index, _data, _char) {
//     //setColor(200, 100, 100)
//     for (_data of [[4, 4, BestScore], [S2, 4, _Int(BestDist)], [4, 11, PlayerScore], [S2, 11, _Int(PlayerDist)]]) {
//         _index = 0
//         for (_char of "" + _data[2]) {
//             symbol(1 * _char, _data[0] + _index++ * 4, _data[1]);
//         }
//         //b++ % 2 && (b = g = r)
//     }
// }

//==@movable===@inline===================================================================
// "game over" background
function drawEnd(_y) {
    setColor(90, 0, 0);
    for (_y = S; _y--; drawHr(_y));
    PV < 0 && init();
}

//==@movable=======================================================================
function startPlayerShooting() {
    PlayerShotDelay = 300 // milliseconds
    BULLETS.push([
        _Int(PlayerSX),
        _Int(PlayerSY)
    ])
}

//==@movable=======================================================================
function startExplosion(x, y) {
    EXPLOSIONS.push([_Int(x), _Int(y), 20])
}

//==@movable=======================================================================
// compute & apply collisions, false = fatal collision
function enemyCollision(E, _r) {
    //drawSquare(E[0],E[1],8); // @remove
    // collision with player    
    if (_Abs(PlayerSY - E[1]) < 8) {
        if (_Abs(PlayerSX - E[0]) < 8) {
            // player"s death
            PlayerJumpDelay = 300; // milliseconds
            PV = 0;
            startExplosion(PlayerSX, PlayerSY);
            PlayerSY = S * S;
            console.log("death") // @remove
            return false;
        }
        PlayerShotDelay < 0 && startPlayerShooting()
    }
    // collision with bullets
    _r = true
    BULLETS = BULLETS.map(
        (_b) => _Abs(_b[1] - E[1]) < 7 && _Abs(_b[0] - E[0]) < 7 ?
            ([_r = startExplosion(...E), S]) : _b
            //([_r = startExplosion(...E), S, PlayerScore++]) : _b
    )
    return _r;
}

// //==@movable=======================================================================
// function enemyDraw1() {
//     ENEMIES = ENEMIES.map(E => (
//         E = E[2](E, 0.08 * T),
//         drawBird(E[0], E[1]),
//         E
//     )).filter(E => E[0] > 0 && enemyCollision(E))
//     ENEMIES.length < 2 && enemyGen1()
// }

// //==@movable=======================================================================
// function enemyGen1(_space, _mode) {
//     _space = _Int(_Rnd() + 1) * 18
//     for (_ = _Int(2 + _Rnd() * 6); _--;) {
//         ENEMIES.push(
//             [
//                 [ // high forward 
//                     S + _space * _,
//                     S2,
//                     (E, v) => (
//                         E[0] -= v, E
//                     )
//                 ],
//                 [  // low forward then up
//                     S + _space * _,
//                     125,
//                     (E, v) => (
//                         ((E[0] < S2) && (E[1] > -10) ? E[1] -= v : E[0] -= v),
//                         E
//                     )
//                 ],
//                 [ // diagonal down
//                     S + _space * _,
//                     20 - _space * _,
//                     (E, v) => (
//                         E[0] -= v,
//                         E[1] < 125 && (E[1] += v),
//                         E
//                     )

//                 ],
//                 [ // up then down
//                     S + _space * _,
//                     90 + _space * _,
//                     (E, v) => (
//                         E[0] -= v,
//                         (E[0] > 150 ? E[1] -= v : E[1] += v),
//                         E
//                     )
//                 ],
//             ][_Int(_Rnd() * 3)]
//         )
//     }
// }

//==@movable=======================================================================
function enemyApply2(E, v) {
    E[0] += v * E[2][0]
    E[1] += v * E[2][1]
    E[0] < E[3] && (E[2] = E[4])
    //if(E[0]<E[3]){E[2]=E[4]}
    drawBird(E[0], E[1])
    return E
}

//==@movable=======================================================================
function enemyDraw2() {
    ENEMIES = ENEMIES
        .map(E => enemyApply2(E, 0.08 * T))
        .filter(E => E[0] > 0 && enemyCollision(E))
    ENEMIES.length < 2 && enemyGen2()

}

//==@movable=======================================================================
function enemyGen2(_space, _count, _config) {
    _space = _Int(_Rnd() + 1) * 18
    _count = _Int(2 + _Rnd() * 4)
    _config = [
        [+S2, [-1, +0], -10],         // high forward 
        [125, [-1, +0], +S2, [-0.4, -1]], // low forward then up
        [+10, [-1, +1], 100, [-1, +0]],  // diagonal down then forward (125-20)
        [+80, [-1, -1], 170, [-1, +1]],  // up then down
    ][_Int(_Rnd() * 3)]
    for (_ofs = 0; _count > _ofs++;) {
        // [X,Y, [VX1, VY1], maxX, [VX2, VY2]]
        ENEMIES.push([S + _space * _ofs, ..._config])
        // moving in opposite direction
        _config[0] -= _config[1][1] * _space;
    }
}
