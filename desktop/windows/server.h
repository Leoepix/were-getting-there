// A small web server for the game's own window. It listens on this computer only and can only send files from the pack.
#pragma once
#include <winsock2.h>
#include "pack.h"

constexpr unsigned short PORT = 8124;  // fixed: saves belong to the address
// Under this name the page counts as safe (pointer lock, sound) and hides the updater and Wi-Fi hosting, which need the Node server.
constexpr char HOST[] = "philly.localhost:8124";

// False if the port is taken.
bool startServer(const Pack &pack);
