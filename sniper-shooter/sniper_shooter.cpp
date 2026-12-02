// ===========================================================================
//  SNIPER SHOOTER
//  A console sniper game written in plain C++ (C++11 or newer).
//  Only standard headers are used - no graphics / audio / third party libs.
//
//  HOW TO BUILD (g++ / MinGW - Code::Blocks, Dev-C++, MSYS2, Linux, macOS)
//  ----------------------------------------------------------------------
//      g++ -std=c++11 sniper_shooter.cpp -o sniper_shooter
//
//  HOW TO BUILD (Visual Studio Developer Command Prompt)
//  ---------------------------------------------------
//      cl /EHsc /std:c++14 sniper_shooter.cpp
//
//  HOW TO RUN
//  ----------
//      sniper_shooter.exe        (Windows)
//      ./sniper_shooter          (Linux / macOS)
//
//  CONTROLS
//  --------
//      W A S D  or  ARROW KEYS ... aim the crosshair
//      SPACE ..................... fire one bullet
//      R ......................... reload the magazine
//      P ......................... pause / resume
//      Q ......................... quit
//      ENTER ..................... start / restart
//
//  NOTE
//  ----
//  The screen is animated with ANSI escape codes (cursor home + erase).
//  Windows 10 / 11 consoles support this; the program switches the console
//  into virtual-terminal mode automatically at start-up.
// ===========================================================================

#define NOMINMAX

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdlib>
#include <iomanip>
#include <iostream>
#include <random>
#include <sstream>
#include <string>
#include <thread>
#include <utility>
#include <vector>

#ifdef _WIN32
#  include <conio.h>
#  include <windows.h>
#  ifndef ENABLE_VIRTUAL_TERMINAL_PROCESSING
#    define ENABLE_VIRTUAL_TERMINAL_PROCESSING 0x0004
#  endif
#else
#  include <sys/select.h>
#  include <termios.h>
#  include <unistd.h>
#endif

using std::string;

// ===========================================================================
//  1. GAME CONSTANTS
// ===========================================================================

const int FIELD_W    = 68;   // width  of the playfield, in characters
const int FIELD_H    = 14;   // height of the playfield, in characters
const int MAX_LEVEL  = 5;    // how many levels the campaign has
const int MAG_SIZE   = 5;    // bullets inside one magazine
const int EXTRA_AMMO = 7;    // spare bullets per level (above the kill quota)
const int FRAME_MS   = 25;   // ~40 frames per second

// ===========================================================================
//  2. COLOURS AND KEY CODES
// ===========================================================================

enum ColorId {
    C_TEXT, C_DIM, C_RED, C_BRIGHT_RED, C_GREEN,
    C_BRIGHT_GREEN, C_YELLOW, C_BRIGHT_YELLOW, C_CYAN, C_COUNT
};

const char* const COLOR[C_COUNT] = {
    "\033[0m",      // C_TEXT
    "\033[2;37m",   // C_DIM
    "\033[31m",     // C_RED
    "\033[1;91m",   // C_BRIGHT_RED
    "\033[32m",     // C_GREEN
    "\033[1;92m",   // C_BRIGHT_GREEN
    "\033[33m",     // C_YELLOW
    "\033[1;93m",   // C_BRIGHT_YELLOW
    "\033[36m"      // C_CYAN
};

// Printable keys are returned as their ASCII value, special keys as these ids.
enum KeyCode {
    KEY_NONE = 0,
    KEY_UP = 1000,
    KEY_DOWN,
    KEY_LEFT,
    KEY_RIGHT
};

// ===========================================================================
//  3. KEYBOARD - non blocking key reader (Windows + POSIX)
// ===========================================================================

class Keyboard {
public:
    Keyboard() {
#ifdef _WIN32
        // Turn on ANSI escape handling for the console window.
        HANDLE out = GetStdHandle(STD_OUTPUT_HANDLE);
        DWORD mode = 0;
        if (GetConsoleMode(out, &mode)) {
            SetConsoleMode(out, mode | ENABLE_VIRTUAL_TERMINAL_PROCESSING);
        }
#else
        // Put the terminal in raw, non blocking mode.
        tcgetattr(STDIN_FILENO, &oldTerm);
        struct termios raw = oldTerm;
        raw.c_lflag &= ~(ICANON | ECHO);
        raw.c_cc[VMIN]  = 1;
        raw.c_cc[VTIME] = 0;
        tcsetattr(STDIN_FILENO, TCSANOW, &raw);
#endif
    }

    ~Keyboard() {
#ifndef _WIN32
        tcsetattr(STDIN_FILENO, TCSANOW, &oldTerm);
#endif
    }

    // Returns the next pending key, or 0 when nothing was pressed.
    int poll() {
#ifdef _WIN32
        if (_kbhit() == 0) return 0;
        int c = _getch();

        // Arrow keys arrive as two codes: 0/224 followed by a direction.
        if (c == 0 || c == 224) {
            if (_kbhit() == 0) return 0;
            int c2 = _getch();
            if (c2 == 72) return KEY_UP;
            if (c2 == 80) return KEY_DOWN;
            if (c2 == 75) return KEY_LEFT;
            if (c2 == 77) return KEY_RIGHT;
            return 0;
        }
        return c;
#else
        unsigned char c = 0;
        if (!readByte(c, 0)) return 0;

        // Arrow keys arrive as ESC [ A / B / C / D.
        if (c == 27) {
            unsigned char seq[2] = { 0, 0 };
            if (readByte(seq[0], 15) && readByte(seq[1], 15) && seq[0] == '[') {
                if (seq[1] == 'A') return KEY_UP;
                if (seq[1] == 'B') return KEY_DOWN;
                if (seq[1] == 'C') return KEY_RIGHT;
                if (seq[1] == 'D') return KEY_LEFT;
            }
            return 27;   // plain ESC key
        }
        return (int)c;
#endif
    }

private:
#ifndef _WIN32
    struct termios oldTerm;

    bool readByte(unsigned char& value, int timeoutMs) {
        fd_set set;
        FD_ZERO(&set);
        FD_SET(STDIN_FILENO, &set);

        struct timeval tv;
        tv.tv_sec  = timeoutMs / 1000;
        tv.tv_usec = (timeoutMs % 1000) * 1000;

        if (select(STDIN_FILENO + 1, &set, NULL, NULL, &tv) <= 0) return false;
        return read(STDIN_FILENO, &value, 1) == 1;
    }
#endif
};

// ===========================================================================
//  4. SMALL TEXT HELPERS
// ===========================================================================

string padRight(const string& s, size_t width) {
    if (s.size() >= width) return s;
    return s + string(width - s.size(), ' ');
}

string padLeft(const string& s, size_t width) {
    if (s.size() >= width) return s;
    return string(width - s.size(), ' ') + s;
}

// 140 -> "0140"
string padNumber(int value, int width) {
    string s = std::to_string(value);
    if ((int)s.size() < width) s = string((size_t)(width - (int)s.size()), '0') + s;
    return s;
}

// 38.44 -> "38.4"
string fixed1(double value) {
    std::ostringstream os;
    os << std::fixed << std::setprecision(1) << value;
    return os.str();
}

// "######----"
string makeBar(double value, double maxValue, int width, char fill, char empty) {
    if (maxValue <= 0.0) maxValue = 1.0;
    double ratio = value / maxValue;
    if (ratio < 0.0) ratio = 0.0;
    if (ratio > 1.0) ratio = 1.0;
    int filled = (int)std::lround(ratio * (double)width);
    if (filled < 0) filled = 0;
    if (filled > width) filled = width;
    return string((size_t)filled, fill) + string((size_t)(width - filled), empty);
}

string centered(const string& s) {
    int pad = (FIELD_W - (int)s.size()) / 2;
    if (pad < 0) pad = 0;
    return string((size_t)pad + 2, ' ') + s;
}

// Every cell of a straight line from (x0,y0) to (x1,y1) - Bresenham.
std::vector<std::pair<int, int> > linePath(int x0, int y0, int x1, int y1) {
    std::vector<std::pair<int, int> > points;
    int dx =  std::abs(x1 - x0);
    int sx = (x0 < x1) ? 1 : -1;
    int dy = -std::abs(y1 - y0);
    int sy = (y0 < y1) ? 1 : -1;
    int error = dx + dy;
    int x = x0;
    int y = y0;

    for (int guard = 0; guard < 4096; ++guard) {
        points.push_back(std::make_pair(x, y));
        if (x == x1 && y == y1) break;
        int twice = 2 * error;
        if (twice >= dy) { error += dy; x += sx; }
        if (twice <= dx) { error += dx; y += sy; }
    }
    return points;
}

// ===========================================================================
//  5. GAME DATA TYPES
// ===========================================================================

struct Cell {
    char    ch;
    ColorId color;
    Cell() : ch(' '), color(C_TEXT) {}
};

struct Enemy {
    double x;
    int    y;
    int    dir;
    bool   alive;
    double respawnTimer;
    double bobTimer;

    Enemy() : x(0.0), y(0), dir(1), alive(false),
              respawnTimer(0.0), bobTimer(0.0) {}
};

struct Popup {
    string  text;
    int     x;
    int     y;
    double  life;
    ColorId color;

    Popup(const string& text_, int x_, int y_, double life_, ColorId color_)
        : text(text_), x(x_), y(y_), life(life_), color(color_) {}
};

struct Shot {
    bool active;
    double age;          // seconds since the trigger was pulled
    double duration;     // time the bullet needs to reach the target
    std::vector<std::pair<int, int> > path;

    Shot() : active(false), age(0.0), duration(0.18) {}
};

struct LevelInfo {
    int    kills;        // targets that must be confirmed
    int    enemies;      // targets alive at the same time
    double enemySpeed;   // cells per second
    double seconds;      // mission time limit
};

const LevelInfo LEVELS[MAX_LEVEL] = {
    {  5, 3,  8.0, 45.0 },
    {  7, 4, 12.0, 45.0 },
    {  9, 5, 16.0, 42.0 },
    { 11, 5, 20.0, 40.0 },
    { 14, 6, 22.0, 38.0 }
};

// ===========================================================================
//  6. THE GAME
// ===========================================================================

class Game {
public:
    // Screens the game can be in.
    enum State { ST_MENU, ST_PLAY, ST_PAUSED, ST_CLEAR, ST_GAMEOVER, ST_WIN };

    Game()
        : state(ST_MENU), running(true), rng(std::random_device()()),
          level(1), score(0), kills(0), killsNeeded(1), streak(0),
          bestStreak(0), shotsFired(0), shotsHit(0),
          mag(MAG_SIZE), reserve(0), reloading(false), reloadLeft(0.0),
          reloadDuration(1.1),
          timeLeft(0.0), timeLimit(1.0), speed(8.0), dryTimer(-1.0),
          bannerTime(0.0), clearBonus(0.0), noticeTime(0.0),
          cx(FIELD_W / 2), cy(FIELD_H / 3)
    {}

    void run() {
        std::cout << "\033[2J\033[H\033[?25l" << std::flush;   // clear, hide cursor

        std::chrono::steady_clock::time_point previous =
            std::chrono::steady_clock::now();

        while (running) {
            std::chrono::steady_clock::time_point now =
                std::chrono::steady_clock::now();
            double dt = std::chrono::duration<double>(now - previous).count();
            previous = now;
            if (dt > 0.10) dt = 0.10;          // ignore long stalls

            int key = 0;
            while ((key = keyboard.poll()) != 0) handleKey(key);

            update(dt);
            render();

            std::this_thread::sleep_for(std::chrono::milliseconds(FRAME_MS));
        }

        std::cout << "\033[0m\033[?25h\033[2J\033[H" << std::flush;  // restore
    }

private:
    // ---- session -----------------------------------------------------------
    Keyboard     keyboard;
    State        state;
    bool         running;
    std::mt19937 rng;

    int level;
    int score;
    int kills;
    int killsNeeded;
    int streak;
    int bestStreak;
    int shotsFired;
    int shotsHit;

    // ---- weapons -----------------------------------------------------------
    int    mag;
    int    reserve;
    bool   reloading;
    double reloadLeft;
    double reloadDuration;

    // ---- mission -----------------------------------------------------------
    double timeLeft;
    double timeLimit;
    double speed;
    double dryTimer;         // > 0 while the "out of ammo" ending is pending
    double bannerTime;
    double clearBonus;
    string endReason;
    string notice;
    double noticeTime;

    // ---- actors ------------------------------------------------------------
    int                 cx;  // crosshair
    int                 cy;
    std::vector<Enemy>  enemies;
    std::vector<Popup>  popups;
    Shot                shot;

public:
    // -----------------------------------------------------------------------
    //  Setup
    // -----------------------------------------------------------------------
    void newGame() {
        score       = 0;
        shotsFired  = 0;
        shotsHit    = 0;
        bestStreak  = 0;
        endReason.clear();
        popups.clear();
        shot = Shot();
        startMission(1);
    }

    void startMission(int lvl) {
        level = lvl;
        const LevelInfo& info = LEVELS[level - 1];

        killsNeeded = info.kills;
        kills       = 0;
        streak      = 0;
        timeLimit   = info.seconds;
        timeLeft    = info.seconds;
        speed       = info.enemySpeed;

        mag         = MAG_SIZE;
        reserve     = info.kills + EXTRA_AMMO - MAG_SIZE;
        if (reserve < 0) reserve = 0;
        reloading    = false;
        reloadLeft   = 0.0;
        reloadDuration = 1.1;

        cx = FIELD_W / 2;
        cy = FIELD_H / 3;

        enemies.clear();
        enemies.resize((size_t)info.enemies);
        for (size_t i = 0; i < enemies.size(); ++i) spawnEnemy(enemies[i]);

        popups.clear();
        shot.active = false;
        dryTimer    = -1.0;
        state       = ST_PLAY;
        setNotice("MISSION " + std::to_string(level) + " STARTED", 1.6);
    }

    // -----------------------------------------------------------------------
    //  Input
    // -----------------------------------------------------------------------
    void handleKey(int key) {
        if (key == 'q' || key == 'Q') {
            running = false;
            return;
        }

        if (state == ST_MENU) {
            if (key == 13 || key == 10 || key == ' ') newGame();
            return;
        }

        if (state == ST_GAMEOVER || state == ST_WIN) {
            if (key == 13 || key == 10 || key == ' ' || key == 'r' || key == 'R') {
                newGame();
            }
            return;
        }

        if (state == ST_CLEAR) {
            if (key == 13 || key == 10 || key == ' ') bannerTime = 0.0;  // skip
            return;
        }

        if (state == ST_PAUSED) {
            if (key == 'p' || key == 'P') state = ST_PLAY;
            return;
        }

        // ---- playing -------------------------------------------------------
        if (key == 'p' || key == 'P') { state = ST_PAUSED; return; }

        switch (key) {
            case 'w': case 'W': case KEY_UP:
                if (cy > 1) --cy;
                break;
            case 's': case 'S': case KEY_DOWN:
                if (cy < FIELD_H - 2) ++cy;
                break;
            case 'a': case 'A': case KEY_LEFT:
                if (cx > 1) --cx;
                break;
            case 'd': case 'D': case KEY_RIGHT:
                if (cx < FIELD_W - 2) ++cx;
                break;
            case ' ':
                fire();
                break;
            case 'r': case 'R':
                startReload();
                break;
            default:
                break;
        }
    }

    // -----------------------------------------------------------------------
    //  Weapons
    // -----------------------------------------------------------------------
    void startReload() {
        if (reloading) return;
        if (mag >= MAG_SIZE) { setNotice("MAGAZINE IS ALREADY FULL", 0.9); return; }
        if (reserve <= 0)    { setNotice("NO RESERVE AMMUNITION", 0.9); return; }

        reloading  = true;
        reloadLeft = reloadDuration;
        setNotice("RELOADING...", 0.4);
    }

    void fire() {
        if (reloading) { setNotice("RELOADING - HOLD YOUR FIRE", 0.7); return; }

        if (mag <= 0) {
            if (reserve > 0) startReload();
            else endGame("OUT OF AMMO");
            return;
        }

        --mag;
        ++shotsFired;

        // Bullet animation: from the muzzle up to where the crosshair is now.
        shot.active   = true;
        shot.age      = 0.0;
        shot.duration = 0.18;
        shot.path     = linePath(FIELD_W / 2, FIELD_H - 1, cx, cy);

        Enemy* hit = enemyAt(cx, cy);
        if (hit != NULL) {
            int enemyX = (int)std::lround(hit->x);
            bool headshot = (cx == enemyX + 1);

            ++streak;
            if (streak > bestStreak) bestStreak = streak;

            int bonus = (streak > 1) ? (streak - 1) * 2 : 0;
            if (bonus > 10) bonus = 10;

            int points = (headshot ? 20 : 10) + bonus;
            score += points;
            ++kills;
            ++shotsHit;

            hit->alive        = false;
            hit->respawnTimer = 1.30;

            popups.push_back(Popup((headshot ? "HEADSHOT +" : "HIT +") +
                                   std::to_string(points),
                                   cx, cy, 0.9,
                                   headshot ? C_BRIGHT_YELLOW : C_GREEN));

            if (kills >= killsNeeded) { levelComplete(); return; }
        } else {
            streak = 0;
            popups.push_back(Popup("MISS", cx, cy, 0.7, C_RED));
        }

        // Last bullet fired and the quota is not reached yet.
        if (mag == 0 && reserve == 0 && !reloading && kills < killsNeeded) {
            dryTimer = 0.7;
        }
    }

    Enemy* enemyAt(int x, int y) {
        for (size_t i = 0; i < enemies.size(); ++i) {
            Enemy& e = enemies[i];
            if (!e.alive) continue;
            int left = (int)std::lround(e.x);
            if (e.y == y && x >= left && x <= left + 2) return &e;
        }
        return NULL;
    }

    // -----------------------------------------------------------------------
    //  Simulation
    // -----------------------------------------------------------------------
    void update(double dt) {
        if (state == ST_MENU || state == ST_PAUSED) return;

        updateEffects(dt);

        if (state == ST_CLEAR) {
            bannerTime -= dt;
            if (bannerTime <= 0.0) {
                if (level >= MAX_LEVEL) state = ST_WIN;
                else                    startMission(level + 1);
            }
            return;
        }

        if (state == ST_GAMEOVER || state == ST_WIN) return;

        // ---- mission is live -----------------------------------------------
        timeLeft -= dt;
        if (timeLeft <= 0.0) {
            timeLeft = 0.0;
            endGame("TIME EXPIRED");
            return;
        }

        if (dryTimer > 0.0) {
            dryTimer -= dt;
            if (dryTimer <= 0.0) {
                endGame("OUT OF AMMO");
                return;
            }
        }

        updateEnemies(dt);

        if (reloading) {
            reloadLeft -= dt;
            if (reloadLeft <= 0.0) {
                reloading = false;
                int needed = MAG_SIZE - mag;
                int taken  = (needed < reserve) ? needed : reserve;
                mag     += taken;
                reserve -= taken;
                setNotice("MAGAZINE READY", 1.0);
            }
        }
    }

    void updateEffects(double dt) {
        if (shot.active) {
            shot.age += dt;
            if (shot.age > shot.duration + 0.35) shot.active = false;
        }

        for (size_t i = 0; i < popups.size(); ) {
            popups[i].life -= dt;
            if (popups[i].life <= 0.0) popups.erase(popups.begin() + (long)i);
            else                       ++i;
        }

        if (noticeTime > 0.0) noticeTime -= dt;
    }

    void updateEnemies(double dt) {
        for (size_t i = 0; i < enemies.size(); ++i) {
            Enemy& e = enemies[i];

            if (!e.alive) {
                e.respawnTimer -= dt;
                if (e.respawnTimer <= 0.0) spawnEnemy(e);
                continue;
            }

            e.x += (double)e.dir * speed * dt;
            double minX = 0.0;
            double maxX = (double)(FIELD_W - 3);
            if (e.x <= minX) { e.x = minX; e.dir =  1; }
            if (e.x >= maxX) { e.x = maxX; e.dir = -1; }

            // From level 3 on, targets also change rows now and then.
            if (level >= 3) {
                e.bobTimer -= dt;
                if (e.bobTimer <= 0.0) {
                    e.bobTimer = randomDouble(1.0, 2.4);
                    e.y        = randomInt(1, FIELD_H - 3);
                }
            }
        }
    }

    void spawnEnemy(Enemy& e) {
        e.alive        = true;
        e.x            = (double)randomInt(2, FIELD_W - 6);
        e.y            = randomInt(1, FIELD_H - 3);
        e.dir          = (randomInt(0, 1) == 0) ? -1 : 1;
        e.respawnTimer = 0.0;
        e.bobTimer     = randomDouble(0.8, 2.2);
    }

    void levelComplete() {
        clearBonus = (double)((int)timeLeft * 5);
        score += (int)clearBonus;
        state      = ST_CLEAR;
        bannerTime = 2.2;
    }

    void endGame(const string& reason) {
        endReason = reason;
        state     = ST_GAMEOVER;
    }

    void setNotice(const string& text, double seconds) {
        notice     = text;
        noticeTime = seconds;
    }

    int randomInt(int lo, int hi) {
        std::uniform_int_distribution<int> dist(lo, hi);
        return dist(rng);
    }

    double randomDouble(double lo, double hi) {
        std::uniform_real_distribution<double> dist(lo, hi);
        return dist(rng);
    }

    // -----------------------------------------------------------------------
    //  Rendering
    // -----------------------------------------------------------------------
    void render() {
        string frame;
        frame.reserve(12000);
        frame += "\033[H";                 // cursor home, then repaint

        if (state == ST_MENU) renderMenu(frame);
        else                  renderMission(frame);

        frame += "\033[J";                 // erase anything left below
        std::cout << frame << std::flush;
    }

    void renderMenu(string& f) {
        f += "\n";
        f += string(COLOR[C_CYAN]) + "  " + string((size_t)FIELD_W, '=') + "\n";
        f += string(COLOR[C_BRIGHT_GREEN]) +
             centered("S N I P E R    S H O O T E R") + "\n";
        f += string(COLOR[C_DIM]) + centered("one shot, one kill") + "\n";
        f += string(COLOR[C_CYAN]) + "  " + string((size_t)FIELD_W, '=') + "\n\n";

        f += string(COLOR[C_YELLOW]) + centered("|") + "\n";
        f += string(COLOR[C_BRIGHT_YELLOW]) + centered("---+---") + "\n";
        f += string(COLOR[C_YELLOW]) + centered("|") + "\n\n";

        f += string(COLOR[C_BRIGHT_YELLOW]) + "      AIM ......... ";
        f += string(COLOR[C_TEXT]) + "W A S D   or   ARROW KEYS\n";

        f += string(COLOR[C_BRIGHT_YELLOW]) + "      FIRE ........ ";
        f += string(COLOR[C_TEXT]) + "SPACE\n";

        f += string(COLOR[C_BRIGHT_YELLOW]) + "      RELOAD ...... ";
        f += string(COLOR[C_TEXT]) + "R\n";

        f += string(COLOR[C_BRIGHT_YELLOW]) + "      PAUSE ....... ";
        f += string(COLOR[C_TEXT]) + "P\n";

        f += string(COLOR[C_BRIGHT_YELLOW]) + "      QUIT ........ ";
        f += string(COLOR[C_TEXT]) + "Q\n\n";

        f += string(COLOR[C_DIM]);
        f += "      Your magazine holds 5 rounds and spare ammo is limited.\n";
        f += "      Every level adds faster targets, more kills to confirm and\n";
        f += "      a shorter clock. Clear the quota before you run dry.\n\n";

        f += string(COLOR[C_CYAN]) + "  " + string((size_t)FIELD_W, '-') + "\n";
        f += string(COLOR[C_BRIGHT_GREEN]) +
             centered("PRESS  ENTER  TO  START THE MISSION") + "\n";
        f += string(COLOR[C_CYAN]) + "  " + string((size_t)FIELD_W, '-') + "\n";
        f += string(COLOR[C_TEXT]);
    }

    void renderMission(string& f) {
        renderHud(f);
        renderField(f);
        renderFooter(f);
    }

    void renderHud(string& f) {
        const string lvl = "LEVEL " + std::to_string(level) + "/" +
                           std::to_string(MAX_LEVEL);
        const string scr = "SCORE " + padNumber(score, 4);
        const string kl  = "KILLS " + std::to_string(kills) + "/" +
                           std::to_string(killsNeeded);

        f += string(COLOR[C_CYAN]) + "  " + padRight("SNIPER SHOOTER", 20) +
             padRight(lvl, 15) + padRight(scr, 18) + kl + "\n";

        // Colour of the clock bar follows the remaining time.
        double ratio = (timeLimit > 0.0) ? (timeLeft / timeLimit) : 0.0;
        ColorId timeColor = C_GREEN;
        if (ratio < 0.22)      timeColor = C_RED;
        else if (ratio < 0.50) timeColor = C_YELLOW;

        const string timeBar = "[" + makeBar(timeLeft, timeLimit, 20, '#', '-') + "]";

        f += string(COLOR[C_TEXT]) + "  TIME " + string(COLOR[timeColor]) +
             timeBar + string(COLOR[C_TEXT]) + " " + padLeft(fixed1(timeLeft) + "s", 6);

        if (reloading) {
            const string reloadBar =
                "[" + makeBar(reloadDuration - reloadLeft, reloadDuration, 8, '#', '-') + "]";
            f += "   " + string(COLOR[C_CYAN]) + "RELOADING " + reloadBar +
                 string(COLOR[C_TEXT]);
        } else {
            ColorId ammoColor = (mag > 0) ? C_YELLOW : C_RED;
            const string ammoBar =
                "[" + makeBar(mag, MAG_SIZE, MAG_SIZE, '#', '-') + "]";
            f += "   " + string(COLOR[ammoColor]) + "AMMO " + ammoBar +
                 string(COLOR[C_TEXT]) + " " + padLeft(std::to_string(reserve), 2);
        }

        f += string(COLOR[C_DIM]) + "   STREAK " + std::to_string(streak) +
             string(COLOR[C_TEXT]) + "\n";
    }

    void renderField(string& f) {
        std::vector<Cell> grid((size_t)(FIELD_W * FIELD_H));

        // A few faint specks so the arena does not look completely empty.
        for (int y = 0; y < FIELD_H; ++y) {
            for (int x = 0; x < FIELD_W; ++x) {
                if (((x * 29 + y * 17) % 53) == 0) {
                    Cell& c  = grid[(size_t)(y * FIELD_W + x)];
                    c.ch     = '.';
                    c.color  = C_DIM;
                }
            }
        }

        drawEnemies(grid);
        putCell(grid, FIELD_W / 2, FIELD_H - 1, '^', C_YELLOW);   // muzzle
        drawShot(grid);
        drawCrosshair(grid);
        drawPopups(grid);

        if (state == ST_PAUSED) {
            std::vector<string> lines;
            lines.push_back("PAUSED");
            lines.push_back("");
            lines.push_back("PRESS P TO RESUME");
            overlayBox(grid, lines, C_BRIGHT_YELLOW);
        } else if (state == ST_CLEAR) {
            std::vector<string> lines;
            lines.push_back("LEVEL " + std::to_string(level) + " CLEARED");
            lines.push_back("+" + std::to_string((int)clearBonus) + " TIME BONUS");
            lines.push_back("");
            lines.push_back((level >= MAX_LEVEL) ? "FINAL DEBRIEF..."
                                                 : "NEXT LEVEL INCOMING...");
            overlayBox(grid, lines, C_BRIGHT_GREEN);
        } else if (state == ST_GAMEOVER) {
            std::vector<string> lines;
            lines.push_back("MISSION FAILED");
            lines.push_back(endReason);
            lines.push_back("");
            lines.push_back("SCORE       " + std::to_string(score));
            lines.push_back("KILLS       " + std::to_string(kills) + "/" +
                            std::to_string(killsNeeded));
            lines.push_back("ACCURACY    " + std::to_string(accuracy()) + "%");
            lines.push_back("BEST STREAK " + std::to_string(bestStreak));
            lines.push_back("");
            lines.push_back("ENTER retry     Q quit");
            overlayBox(grid, lines, C_BRIGHT_RED);
        } else if (state == ST_WIN) {
            std::vector<string> lines;
            lines.push_back("MISSION COMPLETE");
            lines.push_back("ALL 5 LEVELS CLEARED");
            lines.push_back("");
            lines.push_back("FINAL SCORE " + std::to_string(score));
            lines.push_back("ACCURACY    " + std::to_string(accuracy()) + "%");
            lines.push_back("BEST STREAK " + std::to_string(bestStreak));
            lines.push_back("");
            lines.push_back("ENTER play again     Q quit");
            overlayBox(grid, lines, C_BRIGHT_GREEN);
        }

        drawRows(f, grid);
    }

    void drawRows(string& f, const std::vector<Cell>& grid) const {
        const string border = string(COLOR[C_CYAN]) + "  +" +
                              string((size_t)FIELD_W, '-') + "+\n";

        f += border;

        for (int y = 0; y < FIELD_H; ++y) {
            f += string(COLOR[C_CYAN]) + "  |" + string(COLOR[C_TEXT]);

            ColorId current = C_TEXT;
            for (int x = 0; x < FIELD_W; ++x) {
                const Cell& c = grid[(size_t)(y * FIELD_W + x)];
                if (c.color != current) {
                    f += COLOR[c.color];
                    current = c.color;
                }
                f += c.ch;
            }

            f += string(COLOR[C_CYAN]) + "|\n";
        }

        f += border;
        f += string(COLOR[C_TEXT]);
    }

    void drawEnemies(std::vector<Cell>& grid) const {
        const char* body = "<O>";
        for (size_t i = 0; i < enemies.size(); ++i) {
            const Enemy& e = enemies[i];
            if (!e.alive) continue;

            int left = (int)std::lround(e.x);
            for (int k = 0; k < 3; ++k) {
                putCell(grid, left + k, e.y, body[k],
                        (k == 1) ? C_BRIGHT_RED : C_RED);
            }
        }
    }

    void drawShot(std::vector<Cell>& grid) const {
        if (!shot.active || shot.path.empty()) return;

        const int count = (int)shot.path.size();
        const bool fading = (shot.age > shot.duration);

        double progress = shot.age / shot.duration;
        if (progress > 1.0) progress = 1.0;
        int head = (int)std::lround(progress * (double)(count - 1));

        for (int i = 0; i < count; ++i) {
            if (!fading && i > head) break;

            bool isHead = (!fading && i == head);
            putCell(grid, shot.path[(size_t)i].first, shot.path[(size_t)i].second,
                    isHead ? '*' : ':',
                    isHead ? C_BRIGHT_YELLOW : (fading ? C_DIM : C_YELLOW));
        }
    }

    void drawCrosshair(std::vector<Cell>& grid) const {
        if (freeCell(grid, cx - 1, cy)) putCell(grid, cx - 1, cy, '-', C_GREEN);
        if (freeCell(grid, cx + 1, cy)) putCell(grid, cx + 1, cy, '-', C_GREEN);
        if (freeCell(grid, cx, cy - 1)) putCell(grid, cx, cy - 1, '|', C_GREEN);
        if (freeCell(grid, cx, cy + 1)) putCell(grid, cx, cy + 1, '|', C_GREEN);
        putCell(grid, cx, cy, '+', C_BRIGHT_GREEN);
    }

    void drawPopups(std::vector<Cell>& grid) const {
        for (size_t i = 0; i < popups.size(); ++i) {
            const Popup& p = popups[i];
            int x = p.x - (int)p.text.size() / 2;
            int y = (p.y > 0) ? (p.y - 1) : (p.y + 1);

            for (size_t k = 0; k < p.text.size(); ++k) {
                if (p.text[k] == ' ') continue;       // keep the background
                putCell(grid, x + (int)k, y, p.text[k], p.color);
            }
        }
    }

    void overlayBox(std::vector<Cell>& grid,
                    const std::vector<string>& lines,
                    ColorId color) const {
        int innerWidth = 0;
        for (size_t i = 0; i < lines.size(); ++i) {
            if ((int)lines[i].size() > innerWidth) innerWidth = (int)lines[i].size();
        }

        const int boxW = innerWidth + 4;
        const int boxH = (int)lines.size() + 2;
        const int x0   = (FIELD_W - boxW) / 2;
        const int y0   = (FIELD_H - boxH) / 2;

        for (int y = 0; y < boxH; ++y) {
            for (int x = 0; x < boxW; ++x) {
                const bool top    = (y == 0);
                const bool bottom = (y == boxH - 1);
                const bool left   = (x == 0);
                const bool right  = (x == boxW - 1);

                char ch = ' ';
                if (top || bottom)       ch = (left || right) ? '+' : '-';
                else if (left || right)  ch = '|';

                putCell(grid, x0 + x, y0 + y, ch, (top || bottom || left || right)
                                                        ? color : C_TEXT);
            }
        }

        for (size_t i = 0; i < lines.size(); ++i) {
            const int tx = x0 + 2 + (innerWidth - (int)lines[i].size()) / 2;
            const int ty = y0 + 1 + (int)i;

            for (size_t k = 0; k < lines[i].size(); ++k) {
                putCell(grid, tx + (int)k, ty, lines[i][k], color);
            }
        }
    }

    void putCell(std::vector<Cell>& grid, int x, int y,
                 char ch, ColorId color) const {
        if (x < 0 || x >= FIELD_W || y < 0 || y >= FIELD_H) return;
        Cell& c = grid[(size_t)(y * FIELD_W + x)];
        c.ch    = ch;
        c.color = color;
    }

    bool freeCell(const std::vector<Cell>& grid, int x, int y) const {
        if (x < 0 || x >= FIELD_W || y < 0 || y >= FIELD_H) return false;
        const char ch = grid[(size_t)(y * FIELD_W + x)].ch;
        return (ch == ' ' || ch == '.' || ch == ':');
    }

    int accuracy() const {
        if (shotsFired <= 0) return 0;
        return (shotsHit * 100) / shotsFired;
    }

    void renderFooter(string& f) const {
        f += "\n";
        f += string(COLOR[C_DIM]) +
             "  WASD / ARROWS aim   SPACE fire   R reload   P pause   Q quit\n";

        string line;
        ColorId color = C_DIM;
        if (!notice.empty() && noticeTime > 0.0) {
            line  = notice;
            color = C_CYAN;
        } else if (state == ST_PLAY && !reloading && mag == 0) {
            line  = (reserve > 0) ? "MAGAZINE EMPTY - press R to reload"
                                  : "OUT OF AMMO";
            color = C_RED;
        } else if (state == ST_PLAY && reloading) {
            line  = "RELOADING - you cannot fire right now";
            color = C_CYAN;
        } else if (state == ST_PLAY) {
            int left = killsNeeded - kills;
            if (left < 0) left = 0;
            line  = "TARGETS LEFT " + std::to_string(left) +
                    "   ACCURACY " + std::to_string(accuracy()) + "%";
        }

        f += "  " + string(COLOR[color]) + line + string(COLOR[C_TEXT]) + "\n";
    }
};

// ===========================================================================
//  7. ENTRY POINT
// ===========================================================================

int main() {
    std::ios::sync_with_stdio(false);

    Game game;
    game.run();
    return 0;
}
