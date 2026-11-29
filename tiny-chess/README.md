# Tiny Chess — a 4 KB alpha-beta engine

A compact chess engine in one Python file (4,094 bytes): 0x88 board,
negamax alpha-beta with quiescence over captures and promotions, fixed node budget per move (30,000 nodes, iterative deepening), formula-based
piece-square evaluation, MVV-LVA move ordering. No clock, no randomness:
the same position always gets the same move, so replays match.

It plays the house gauntlet through the env at MAKEFUN_ENV_URL.
