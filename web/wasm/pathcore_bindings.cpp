// Thin extern "C" layer over pathcore (github.com/Blackstorm-619/pathfinding-visualizer, core/)
// for the live demo on the portfolio (decisions/0028). Built by scripts/build-wasm.sh.
//
// Every argument is checked here before pathcore sees it (sizes 3-99, cells in bounds,
// algorithm 0-3), so pathcore's argument checks never throw in this no-exceptions build.
// Grid::load/save and other stream code are not bound, to keep the module small.

#include "pathcore/Grid.h"
#include "pathcore/MazeGenerator.h"
#include "pathcore/Search.h"

#include <emscripten/emscripten.h>

#include <cstddef>
#include <cstdint>
#include <optional>
#include <vector>

namespace {

constexpr int kMinSize = 3;
constexpr int kMaxSize = 99;

std::optional<pathcore::Grid> grid;
std::vector<std::uint8_t> walls;    // row-major copy of the grid's walls, 1 = wall
std::vector<std::int32_t> visited;  // x,y pairs of the last solve
std::vector<std::int32_t> path;     // x,y pairs of the last solve
double elapsedMs = 0.0;

void clearResult() {
    visited.clear();
    path.clear();
    elapsedMs = 0.0;
}

void copyPoints(const std::vector<pathcore::Point>& points, std::vector<std::int32_t>& out) {
    out.clear();
    out.reserve(points.size() * 2);
    for (const pathcore::Point p : points) {
        out.push_back(p.x);
        out.push_back(p.y);
    }
}

bool inBounds(int x, int y) { return grid && grid->inBounds(pathcore::Point{x, y}); }

}  // namespace

extern "C" {

/// Generate a maze. Returns 1, or 0 (and keeps the current maze) if w or h is outside 3-99.
EMSCRIPTEN_KEEPALIVE int pf_generate(int w, int h, std::uint32_t seed, double loops) {
    if (w < kMinSize || w > kMaxSize || h < kMinSize || h > kMaxSize) return 0;
    if (!(loops >= 0.0 && loops <= 1.0)) loops = 0.0;  // also rejects NaN
    grid.emplace(pathcore::generateMaze(w, h, seed, loops));
    walls.assign(static_cast<std::size_t>(w) * static_cast<std::size_t>(h), 0);
    for (std::size_t i = 0; i < walls.size(); ++i) walls[i] = grid->isWall(grid->point(i)) ? 1 : 0;
    clearResult();
    return 1;
}

/// Set or clear a wall. Returns 1 if the cell changed; 0 out of bounds, on start or end, or unchanged.
EMSCRIPTEN_KEEPALIVE int pf_set_wall(int x, int y, int wall) {
    if (!inBounds(x, y)) return 0;
    const pathcore::Point p{x, y};
    if (!grid->setWall(p, wall != 0)) return 0;
    walls[grid->index(p)] = wall != 0 ? 1 : 0;
    return 1;
}

EMSCRIPTEN_KEEPALIVE int pf_width() { return grid ? grid->width() : 0; }
EMSCRIPTEN_KEEPALIVE int pf_height() { return grid ? grid->height() : 0; }
EMSCRIPTEN_KEEPALIVE std::uint8_t* pf_walls_ptr() { return walls.data(); }

EMSCRIPTEN_KEEPALIVE int pf_start_x() { return grid && grid->start() ? grid->start()->x : -1; }
EMSCRIPTEN_KEEPALIVE int pf_start_y() { return grid && grid->start() ? grid->start()->y : -1; }
EMSCRIPTEN_KEEPALIVE int pf_end_x() { return grid && grid->end() ? grid->end()->x : -1; }
EMSCRIPTEN_KEEPALIVE int pf_end_y() { return grid && grid->end() ? grid->end()->y : -1; }

/// Run a search: 0 Dijkstra, 1 A*, 2 BFS, 3 DFS. Returns 1 if a path was found.
EMSCRIPTEN_KEEPALIVE int pf_solve(int algorithm) {
    clearResult();
    if (!grid || algorithm < 0 || algorithm > 3) return 0;
    static constexpr pathcore::Algorithm kAlgorithms[] = {
        pathcore::Algorithm::Dijkstra, pathcore::Algorithm::AStar, pathcore::Algorithm::BFS,
        pathcore::Algorithm::DFS};
    const pathcore::SearchResult result = pathcore::solve(*grid, kAlgorithms[algorithm]);
    copyPoints(result.visited, visited);
    copyPoints(result.path, path);
    elapsedMs = result.stats.elapsedMs;
    return result.found ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t* pf_visited_ptr() { return visited.data(); }
EMSCRIPTEN_KEEPALIVE std::int32_t* pf_path_ptr() { return path.data(); }
EMSCRIPTEN_KEEPALIVE int pf_visited_len() { return static_cast<int>(visited.size() / 2); }
EMSCRIPTEN_KEEPALIVE int pf_path_len() { return static_cast<int>(path.size() / 2); }
EMSCRIPTEN_KEEPALIVE double pf_elapsed_ms() { return elapsedMs; }

}  // extern "C"
