#include "server.h"
#include <ws2tcpip.h>
#include <cstdlib>
#include <thread>

namespace {
constexpr size_t MOST = 32768;  // longest request head

std::string lower(std::string_view s) {
  std::string r(s);
  for (char &c : r) if (c >= 'A' && c <= 'Z') c += 32;
  return r;
}
// the value of one header, or nothing
std::string_view header(std::string_view head, std::string_view name) {
  for (size_t a = head.find("\r\n"); a != head.npos;) {
    a += 2;
    size_t b = head.find("\r\n", a);
    std::string_view line = head.substr(a, b == head.npos ? b : b - a);
    size_t c = line.find(':');
    if (c == name.size() && lower(line.substr(0, c)) == name) {
      line.remove_prefix(c + 1);
      while (!line.empty() && (line.front() == ' ' || line.front() == '\t')) line.remove_prefix(1);
      while (!line.empty() && (line.back() == ' ' || line.back() == '\t')) line.remove_suffix(1);
      return line;
    }
    a = b;
  }
  return {};
}
bool sendAll(SOCKET s, const char *p, uint64_t n) {
  while (n) {
    int k = send(s, p, static_cast<int>(n < 1 << 20 ? n : 1 << 20), 0);
    if (k <= 0) return false;
    p += k;
    n -= k;
  }
  return true;
}
const char *type(std::string_view path) {
  static const std::pair<std::string_view, const char *> T[] = {
      {".html", "text/html; charset=utf-8"}, {".js", "text/javascript; charset=utf-8"}, {".css", "text/css; charset=utf-8"},
      {".jpg", "image/jpeg"}, {".png", "image/png"}, {".webp", "image/webp"}, {".webmanifest", "application/manifest+json"},
      {".json", "application/json"}, {".mp3", "audio/mpeg"}, {".wav", "audio/wav"}, {".wasm", "application/wasm"}};
  for (auto &[ext, t] : T)
    if (path.size() > ext.size() && path.substr(path.size() - ext.size()) == ext) return t;
  return "application/octet-stream";
}
std::string path(std::string_view target) {
  target = target.substr(0, target.find('?'));
  std::string r;
  for (size_t i = 0; i < target.size(); i++) {
    if (target[i] == '%' && i + 2 < target.size()) {
      const char hex[3] = {target[i + 1], target[i + 2], 0};
      char *end;
      long v = strtol(hex, &end, 16);
      if (end == hex + 2) { r += static_cast<char>(v); i += 2; continue; }
    }
    r += target[i];
  }
  return r == "/" ? "index.html" : r.empty() ? r : r.substr(1);
}
// "bytes=a-b", "bytes=a-" or "bytes=-n". 0: no usable range, send it all. 1: a to b. -1: outside the file.
int range(std::string_view v, uint64_t size, uint64_t &a, uint64_t &b) {
  if (v.substr(0, 6) != "bytes=") return 0;
  v.remove_prefix(6);
  size_t dash = v.find('-');
  if (dash == v.npos || v.size() < 2 || v.size() > 40) return 0;
  std::string from(v.substr(0, dash)), to(v.substr(dash + 1));
  if ((from + to).find_first_not_of("0123456789") != std::string::npos) return 0;
  const uint64_t t = strtoull(to.c_str(), nullptr, 10);
  if (from.empty()) {
    if (!t || !size) return -1;
    a = t < size ? size - t : 0;
    b = size - 1;
    return 1;
  }
  a = strtoull(from.c_str(), nullptr, 10);
  b = to.empty() || t >= size ? size - 1 : t;
  return a >= size ? -1 : b < a ? 0 : 1;
}

// One request. False: hang up.
bool answer(SOCKET s, const Pack &pack, std::string_view head) {
  const size_t a = head.find(' '), b = a == head.npos ? a : head.find(' ', a + 1);
  if (b == head.npos || b > head.find("\r\n")) return false;
  const std::string_view method = head.substr(0, a);
  const bool body = method == "GET", keep = lower(header(head, "connection")) != "close";
  std::string h = "HTTP/1.1 ";
  uint64_t from = 0, n = 0;
  const File *f = nullptr;
  const std::string p = path(head.substr(a + 1, b - a - 1)), host = lower(header(head, "host"));
  // The name must be ours, so no website can reach the game by pointing its own name at this computer.
  if (host != HOST && host != "127.0.0.1:8124") h += "403 Forbidden\r\n";
  else if (!body && method != "HEAD") { sendAll(s, "HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\nConnection: close\r\n\r\n", 76); return false; }
  else if (p.empty() || p[0] == '@' || !(f = pack.find(p))) { f = nullptr; h += "404 Not Found\r\n"; }
  else {
    const std::string tag = '"' + f->tag + '"';
    uint64_t to = 0;
    const int r = f->gzip ? 0 : range(header(head, "range"), f->size, from, to);
    n = f->size;
    if (header(head, "if-none-match") == tag) { h += "304 Not Modified\r\n"; f = nullptr; }
    else if (r < 0) { h += "416 Range Not Satisfiable\r\nContent-Range: bytes */" + std::to_string(n) + "\r\n"; f = nullptr; }
    else if (r) {
      h += "206 Partial Content\r\nContent-Range: bytes " + std::to_string(from) + '-' + std::to_string(to) + '/' + std::to_string(n) + "\r\n";
      n = to - from + 1;
    } else { h += "200 OK\r\n"; from = 0; }
    h += "ETag: " + tag + "\r\nCache-Control: no-cache\r\n";
    if (f) {
      h += std::string("Content-Type: ") + type(p) + "\r\n";
      h += f->gzip ? "Content-Encoding: gzip\r\n" : "Accept-Ranges: bytes\r\n";
    }
  }
  if (!f) n = 0;
  h += "Content-Length: " + std::to_string(n) + "\r\nX-Content-Type-Options: nosniff\r\n\r\n";
  return sendAll(s, h.data(), h.size()) && (!f || !body || sendAll(s, f->data + from, n)) && keep;
}

void serve(SOCKET s, const Pack &pack) {
  std::string in;
  char part[4096];
  for (;;) {
    const size_t end = in.find("\r\n\r\n");
    if (end != in.npos) {
      if (!answer(s, pack, std::string_view(in).substr(0, end))) break;
      in.erase(0, end + 4);
      continue;
    }
    if (in.size() > MOST) break;
    const int n = recv(s, part, sizeof part, 0);
    if (n <= 0) break;
    in.append(part, n);
  }
  shutdown(s, SD_SEND);
  closesocket(s);
}
}  // namespace

bool startServer(const Pack &pack) {
  WSADATA w;
  if (WSAStartup(MAKEWORD(2, 2), &w)) return false;
  // Browsers may try either address for "localhost" names. The second one is a bonus: not every computer has it.
  auto door = [&pack](int family) {
    SOCKET s = socket(family, SOCK_STREAM, IPPROTO_TCP);
    if (s == INVALID_SOCKET) return false;
    BOOL yes = 1;
    setsockopt(s, SOL_SOCKET, SO_EXCLUSIVEADDRUSE, reinterpret_cast<char *>(&yes), sizeof yes);
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_port = htons(PORT);
    a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    sockaddr_in6 b{};
    b.sin6_family = AF_INET6;
    b.sin6_port = htons(PORT);
    b.sin6_addr.s6_addr[15] = 1;
    const bool six = family == AF_INET6;
    if (bind(s, six ? reinterpret_cast<sockaddr *>(&b) : reinterpret_cast<sockaddr *>(&a), six ? sizeof b : sizeof a) || listen(s, SOMAXCONN)) {
      closesocket(s);
      return false;
    }
    std::thread([s, &pack] {
      for (;;) {
        SOCKET c = accept(s, nullptr, nullptr);
        if (c == INVALID_SOCKET) { Sleep(20); continue; }
        BOOL yes = 1;
        setsockopt(c, IPPROTO_TCP, TCP_NODELAY, reinterpret_cast<char *>(&yes), sizeof yes);
        try { std::thread(serve, c, std::cref(pack)).detach(); } catch (...) { closesocket(c); }
      }
    }).detach();
    return true;
  };
  if (!door(AF_INET)) return false;
  door(AF_INET6);
  return true;
}
