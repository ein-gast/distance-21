//==@static=======================================================================
var S = 200, S2 = S / 2,// screen size
    GroundSZ = 40, // ground block size
    _D = document, // shortcut
    _Int = Math.round, // shortcut
    _Rnd = Math.random, // shortcut
    _Abs = Math.abs, // shortcut
    _C = _D.getElementById("c"),
    ctx = _C.getContext("2d", { alpha: false }),
    im = ctx.getImageData(0, 0, S, _C.width = _C.height = S),
    _PIXELS = im.data, // pixels
    r, g, b,/* a = 255,*/ // pencil color
    drawPixel = drawCPixel, // drawPixel method
    _ofs, // byte offset 
    SNOW = [], // [x,y]
    //PARTICLES = [], // particles [x,y,vx,vy,z] 0,1,2,3,4
    TEXTURE = [],//new Float32Array(S * S), // random texture
    LIGHTMAP = [], // xy light map (light texture)
    _CACHE_DIST_VALUE = [],//new Float32Array(S * S), // precomputed f(a,b) = 1/(a^2+b^2)

    // GLOBAL (!) state variables
    FIELD = [], // ground map, 0 - hole,  1 - ground, 2 - hill
    ENEMIES = [], // [x,y, algo]
    BULLETS = [], // [x,y]
    EXPLOSIONS = [], // [x,y, phase]...
    LIGHTS = [], // [x,y] lights
    PV, // player vertical velocity
    //sh = 0, // background shift
    tp = 0, // previous time
    t0, // current time delta
    PlayerScore, BestScore = 0,
    PlayerDist, BestDist = 0, // player position in field
    PlayerSY, // vertical player postition on screen
    PlayerSX = S / 4, // fixed horisontal position on screen
    PlayerShotDelay = 0,
    PlayerJumpDelay = 0,

    // is player on floor
    getFloorHeight = () => [500, S - 40, S - 60][FIELD[_Int((PlayerDist + PlayerSX) / GroundSZ)]],
    // player action = jump
    onPlayerAction = () => PV = (PlayerJumpDelay < 0 && PlayerSY > S2) ? -0.2 : PV,

    // FONT =
    //     "*** ********* ****************" +
    //     "* *  *  *  ** **  *    ** ** *" +
    //     "* *  **** *********** * ******" +
    //     "* *  **    *  *  ** **  * *  *" +
    //     "***  *******  ********  ******"
    // ;
    FONT =
        "map height*** image-rendering:" +
        "* *  *  *  ** **  *    && || *" +
        "* *  Math ImageData** * ******" +
        "* *  **    *  *  ** **  * *  *" +
        "abs  *******  ********  return"
    ;
_C.style = "height:95vmin;image-rendering:crisp-edges;image-rendering:pixelated;";

//==@movable=======================================================================
// bind input
["key", "mouse"].map(e => _D.addEventListener(e + "down", onPlayerAction));
//==@movable=======================================================================
//precompute functions
for (y = S; y--;) {
    for (x = S; x--;) {
        _CACHE_DIST_VALUE[y * S + x] = x + y ? 1 / (y * y + x * x) : 900;
        TEXTURE[y * S + x] = (0.5 + 0.5 * _Rnd()) * (/*y<S/2?1:*/1 - 4 * (y / S - 0.5) * (y / S - 0.5));
        if (x < 51 && y < 51) LIGHTMAP[y * S + x] = [0, 0, 0];
    }
}
//snow seed
for (x = 180; x--;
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
var frCount = 0; // @remove
var seconElapsed = 0; // @remove
// draw frame (time milliseconds)
function processFrame(t) {
    t0 = t - tp
    seconElapsed += t0; frCount++;// @remove
    //if (seconElapsed > 100) { console.log(1000 * frCount / seconElapsed); frCount = seconElapsed = 0; }// @remove
    t0 = t0 > 25 ? 25 : t0 // skiptime limit
    //sh -= t0;
    PlayerShotDelay -= t0
    PlayerJumpDelay -= t0
    LIGHTS = []
    // DRAW START
    //drawPixel = drawCPixel
    if (PlayerSY < S) {
        PlayerDist += t0 * 0.07
        clearSky();
        //_Rnd() < 0.05 && enemyGen()
        // ENEMIES.length == 0 && enemyGen1()
        ENEMIES.length < 2 && enemyGen2()
    } else {
        drawEnd();
    }
    //drawBackground(0.35 * sh)
    drawSnow(0, S2/*, t0*/)
    //
    drawPixel = drawTPixel;
    drawGround();
    drawPixel = drawCPixel;
    //

    if (PlayerSY < S) {
        drawPlayer(/*t0*/);
        //[r, g, b] = [10, 220, 10];
        // if (PV > 0) { drawRay(PlayerSX + 8, PlayerSY - 4, 1) }
    }

    //enemyDraw1(/*t0*/);
    enemyDraw2();
    applyLightmap()

    drawParticles(/*t0*/)
    drawSnow(S2, S/*, t0*/)
    //
    drawHUD()

    computeLightmap()
    // DRAW END
    tp = t
    ctx.putImageData(im, 0, 0);
    //sh > 1000 && document.ddd() // @remove
    BestDist = BestDist < PlayerDist ? PlayerDist : BestDist;
    BestScore = BestScore < PlayerScore ? PlayerScore : BestScore;
    requestAnimationFrame(processFrame);
}

//==@movable=======================================================================
function init() {
    //FIELD = []
    ENEMIES = []

    PlayerScore = 0
    PlayerSY = S2 // vertical player postition 
    PlayerDist = 0 // const
    PV = 0 // player vertical velocity
    //sh = 0, // background shift

    // init level ground    
    for (_ofs = 900; _ofs--;) {
        FIELD[_ofs] = (_ofs < 10) ? 1 : [0, 1, 1, 2][_Int(_Rnd() * 3)];
    }
    console.log(FIELD.join(" ")); // @remove
    // init lightmap
    computeLightmap();
}

//==@movable=======================================================================
// player (step)
function drawPlayer(/*t0,*/ _f) {
    _f = getFloorHeight() - 7
    // acceleration & fall
    PlayerSY += PV * t0
    // player on- or below- the floor
    if (PlayerSY > _f /* && PlayerSY - f < 25*/) {
        PlayerSY = _f;
        // if (PV > 0) {
        //     PARTICLES.push([PlayerSX - 6, PlayerSY - 5, +.2, -PV])
        //     PARTICLES.push([PlayerSX - 6, PlayerSY - 5, -.2, -PV])
        // }
        PV = 0;
    } else {
        if (PV < 0) {
            // rocket engine
            [r, g, b] = [220, 220, 80];
            drawTriangle(PlayerSX, PlayerSY + 6, -3)
            litLight(PlayerSX, PlayerSY + 8, 0.2)
        }
        PV += 0.0005 * t0
    }

    [r, g, b] = [10, 100, 250];
    // if (_f < S) {
    //     [r, g, b] = [10, 100, 250];
    // } else {
    //     [r, g, b] = [200, 10, 10];
    // }

    // draw body
    //drawSquare(PlayerSX, PlayerSY - 10, 5)
    drawBox(PlayerSX, PlayerSY, 5)
    // draw legs
    drawBox(PlayerSX - 6, PlayerSY + 4, 2)
    drawBox(PlayerSX + 6, PlayerSY + 4, 2)

}

//==@movable=======================================================================
// compute light in pixel
function computeLight(x, y, _K) {
    var vr = 0, vg = 0, vb = 0;
    LIGHTS.map((L) => {
        //_K = L[2] * 50.0 / ((x - L[0]) * (x - L[0]) + (y - L[1]) * (y - L[1]))
        // _A = (x - L[0])
        // _B = (y - L[1])
        _K = L[2] * 5.0 * _CACHE_DIST_VALUE[S * _Abs(x - L[0]/*_A*/) + _Abs(y - L[1]/*_B*/)]
        vr += L[3][0] * _K;
        vg += L[3][1] * _K;
        vb += L[3][2] * _K;
    });
    return [1 + vr, 1 + vg, 1 + vb];
}

//==@movable=======================================================================
function computeLightmap() {
    LIGHTMAP = LIGHTMAP.map((_, ofs) => computeLight((ofs * 4) % S, (ofs * 4 - (ofs * 4) % S) / S))
}

//==@movable=======================================================================
function getLightmap(x, y) {
    return LIGHTMAP[S * _Int(y / 4) + _Int(x / 4)];
}

//==@movable=======================================================================
function applyLightmap(_val, x, y) {
    for (x = S; x--;) {
        for (y = S; y--;) {
            _val = getLightmap(x, y);//L.IGHTMAP[S * _Int(y / 4) + _Int(x / 4)];
            _ofs = 4 * (S * y + x);
            _PIXELS[_ofs] *= _val[0];
            _PIXELS[_ofs + 1] *= _val[1];
            _PIXELS[_ofs + 2] *= _val[2];
        }
    }
}

//==@movable=======================================================================
// pixel
function litLight(x, y, value) {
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
        _ofs = 4 * (S * (y % S) + (x % S)),
        _PIXELS[_ofs] = r,
        _PIXELS[_ofs + 1] = g,
        _PIXELS[_ofs + 2] = b
        //_PIXELS[_ofs + 3] = a
    )
}

//==@movable=======================================================================
// textured pixel
function drawTPixel(x, y, _tex) {
    //_tex = getTexture(_Int(x + PlayerDist) % S, y)
    _tex = TEXTURE[y * S + _Abs(_Int(x + PlayerDist) % S)]
    x >= 0 && y >= 0 && x < S && y < S && (
        _ofs = 4 * (S * (y % S) + (x % S)),
        _PIXELS[_ofs] = r * _tex,
        _PIXELS[_ofs + 1] = g * _tex,
        _PIXELS[_ofs + 2] = b * _tex
        //_PIXELS[_ofs + 3] = a
    )
}

//==@movable=======================================================================
// horizontal line
function drawHr(y, _x) {
    for (_x = S; _x--; drawPixel(_x, y));
}

//==@movable=======================================================================
// horizontal ray
// function drawRay(x, y, Xdirection, _sh) {
//     x = _Int(x); y = _Int(y);
//     _sh = _Int(28 * _Rnd());
//     for (; x < S && x > 0; x += Xdirection) {
//         drawPixel(x, y);
//         x % 16 == 0 && x < 180 && litLight(x + _sh, y, 0.2);
//     }
// }

//==@movable=======================================================================
// clear bg
function clearSky(_y) {
    r = g = b = 2;
    for (_y = S; _y >= 0; drawHr(_y--));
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
// drawSquareuare of size z
// function drawSquare(x, y, z) {
//     var k, t,
//         v = [1, 0, 0, 1, -1, 0, 0, -1] // velocity vector
//     x = _Int(x - z); y = _Int(y - z);
//     for (k = 0; k <= 8; k += 2) {
//         for (t = 0; t < 2 * z; t++) {
//             drawPixel(x, y)
//             x += v[k]
//             y += v[k + 1]
//         }
//     }
// }

//==@movable=======================================================================
// background (shift)
// function drawBackground(sh) {
//     [r, g, b] = [100, 0, 0];
//     drawSquare(S + _Int(50 + sh) % S, 5, 10);

//     [r, g, b] = [10, 120, 0];
//     drawSquare(S + _Int(100 + sh) % S, 100, 20);
// }

//==@movable=======================================================================
// ground (shift)
function drawGround(_i, _p) {
    r = g = b = 90;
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
// sparks
function drawParticles(/*t0*/) {
    //r = g = b = 200;
    // PARTICLES = PARTICLES.map(
    //     (pp) => (
    //         drawPixel(_Int(pp[0]), _Int(pp[1])),
    //         litLight(_Int(pp[0]), _Int(pp[1]), 0.5),
    //         [
    //             pp[0] + pp[2] * t0,
    //             pp[1] + pp[3] * t0,
    //             pp[2],
    //             pp[3] + 0.001 * t0
    //         ])
    // ).filter(
    //     // out of screen
    //     (pp) => pp[0] > 0 && pp[0] < S && pp[1] > 0 && pp[1] < S
    // )
    r = b = 20; g = 200;
    BULLETS = BULLETS.map((bb) => (
        bb[0] += 0.3 * t0,
        drawBox(bb[0], bb[1], 2),
        litLight(bb[0], bb[1], 0.4),
        bb
    )).filter(
        (bb) => isIn(bb[0], bb[1])//bb[0] > 0 && bb[0] < S && bb[1] > 0 && bb[1] < S
    );
    //[r, g, b] = [200, 100, 100];
    r = 200; g = b = 100;
    EXPLOSIONS = EXPLOSIONS.map(
        (ee) => (
            litLight(ee[0], ee[1], ee[2] -= 0.2 * t0),
            ee
        )

    ).filter(
        ee => ee[2] > 0
    )
}

//==@movable=======================================================================
// draw snow particles
function drawSnow(from, to, /*t0,*/ _v) {
    SNOW = SNOW.map(P => {
        if (from < P[2] || P[2] >= to) return P;
        _ofs = 4 * (S * _Int(P[1]) + _Int(P[0]));
        _v = getLightmap(P[0], P[1]);//L.IGHTMAP[S * _Int(P[1] / 4) + _Int(P[0] / 4)];
        // if (_v === undefined) { console.log(_v, P) } // @remove

        _PIXELS[_ofs] += P[2] * 2 + _v[0] * 4;
        _PIXELS[_ofs + 1] += P[2] * 2 + _v[1] * 4;
        _PIXELS[_ofs + 2] += P[2] * 2 + _v[2] * 4;

        P[0] = P[0] - t0 * P[2] * 0.001 * P[3];
        P[1] = P[1] + t0 * P[2] * 0.0005 * P[4];
        P[0] = P[0] < 0 ? S : P[0];
        P[1] = P[1] > S ? 0 : P[1]
        return P;
    })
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
function drawBird(x, y) {
    [r, g, b] = [100, 100, 80];
    drawBox(x, y, 3);
    [r, g, b] = [10, 100, 10];
    drawTriangle(x, y + 2, -8)
    drawTriangle(x, y - 2, +8)
}

// function drawTank (x, y) {
//     [r, g, b] = [10, 100, 10];
//     drawBox(x, y - 6, 4);
//     drawTriangle(x + 5, y - 2, +8);
//     drawTriangle(x - 4, y - 2, +8);
//     [r, g, b] = [0, 80, 0];
//     drawTriangle(x + 1, y - 7, -5);
//     [r, g, b] = [100, 100, 80];
//     drawTriangle(x + 1, y - 7, -4);
// }

//==@movable=======================================================================
// print symbol
function symbol(index, x, y, _i) {
    for (_i = 5; _i--;
        FONT.charAt(30 * _i + 3 * index) != " " && drawPixel(x, y + _i),
        FONT.charAt(30 * _i + 3 * index + 1) != " " && drawPixel(x + 1, y + _i),
        FONT.charAt(30 * _i + 3 * index + 2) != " " && drawPixel(x + 2, y + _i)
    );
}

//==@movable===@inline====================================================================
function drawHUD(_index, _data, _char) {
    b = g = 100; r = 200;
    for (_data of [[4, 2, BestScore], [S2, 2, _Int(BestDist)], [4, 10, PlayerScore], [S2, 10, _Int(PlayerDist)]]) {
        _index = 0
        for (_char of "" + _data[2]) {
            symbol(1 * _char, _data[0] + _index++ * 4, _data[1]);
        }
        b++ % 2 && (b = g = r)
    }
    // _index = 0;
    // for (_char of "" + PlayerScore) symbol(1 * _char, 10 + _index++ * 4, 10);
    // _index = 0;
    // for (_char of "" + _Int(PlayerDist)) symbol(1 * _char, S2 + _index++ * 4, 10);
    // g = b = 100;
    // _index = 0;
    // for (_char of "" + BestScore) symbol(1 * _char, 10 + _index++ * 4, 2);
    // _index = 0;
    // for (_char of "" + _Int(BestDist)) symbol(1 * _char, S2 + _index++ * 4, 2);
}

//==@movable===@inline===================================================================
// "game over" background
function drawEnd(_y) {
    g = b = 0; r = 90;
    for (_y = S; _y--; drawHr(_y));
    PV < 0 && init();
}

//==@movable=======================================================================
function startPlayerShooting() {
    PlayerShotDelay = 300 // milliseconds
    BULLETS.push([
        PlayerSX,
        PlayerSY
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
            ([_r = startExplosion(E[0], E[1]), PlayerScore++, false, S]) : _b
    )
    return _r;
}

//==@movable=======================================================================
function enemyDraw1(/*t0*/) {
    // drawTank(S * 3 / 4, S - 40)
    ENEMIES = ENEMIES.map(E => (
        E = E[2](E, 0.08 * t0),
        drawBird(E[0], E[1]),
        E
    )).filter(E => E[0] > 0 && enemyCollision(E))
}

//==@movable=======================================================================
function enemyGen1(_space, _mode) {
    _space = _Int(_Rnd() + 1) * 18
    for (_ofs = _Int(2 + _Rnd() * 6); _ofs--;) {
        ENEMIES.push(
            [
                [ // high forward 
                    S + _space * _ofs,
                    S2,
                    (E, v) => (
                        E[0] -= v, E
                    )
                ],
                [  // low forward then up
                    S + _space * _ofs,
                    125,
                    (E, v) => (
                        ((E[0] < S2) && (E[1] > -10) ? E[1] -= v : E[0] -= v),
                        E
                    )
                ],
                [ // diagonal down
                    S + _space * _ofs,
                    20 - _space * _ofs,
                    (E, v) => (
                        E[0] -= v,
                        E[1] < 125 && (E[1] += v),
                        E
                    )

                ],
                [ // up then down
                    S + _space * _ofs,
                    90 + _space * _ofs,
                    (E, v) => (
                        E[0] -= v,
                        (E[0] > 150 ? E[1] -= v : E[1] += v),
                        E
                    )
                ],
            ][_Int(_Rnd() * 3)]
        )
    }
}

//==@movable=======================================================================
function enemyApply2(E, v) {
    E[0] += v * E[2][0]
    E[1] += v * E[2][1]
    E[0] < E[3] && (E[2] = E[4])
    //if(E[0]<E[3]){E[2]=E[4]}
    drawBird(E[0], E[1])
    return E
}

function enemyDraw2() {
    ENEMIES = ENEMIES
        .map(E => enemyApply2(E, 0.08 * t0))
        .filter(E => E[0] > 0 && enemyCollision(E))
}

//==@movable=======================================================================
function enemyGen2(_space,_count) {
    _space = _Int(_Rnd() + 1) * 18
    _count=_Int(2 + _Rnd() * 4)
    _config = [
        [+S2, [-1, +0], -10],         // high forward 
        [125, [-1, +0], +S2, [-0.4, -1]], // low forward then up
        [+10, [-1, +1], 105, [-1, +0]],  // diagonal down then forward (125-20)
        [+80, [-1, -1], 170, [-1, +1]],  // up then down
    ][_Int(_Rnd() * 3)]
    for (_ofs = 0; _count>_ofs++;) {
        // [X,Y, [VX1, VY1], maxX, [VX2, VY2]]
        ENEMIES.push([S + _space * _ofs, ..._config])
        // moving in opposite direction
        _config[0] -= _config[1][1] * _space;
    }
    //console.log(ENEMIES);xxxx();
}


//function isOut1(x){return x<0 || x>S }
function isIn(x, y) { return x > 0 && y > 0 && x < S && y < S }