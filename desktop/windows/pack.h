// The game's files, appended to the exe by build.py and read straight from there. Nothing is unpacked to disk.
#pragma once
#include <windows.h>
#include <cstdint>
#include <cstring>
#include <string>
#include <string_view>
#include <unordered_map>

struct File {
  const char *data;
  uint64_t size;
  bool gzip;         // stored compressed, and sent that way
  std::string tag;   // changes when the file does
};

class Pack {
  std::unordered_map<std::string, File> files;

public:
  // Layout: exe, file contents, index, then a 24 byte end: "WGTPACK1", index offset, index size.
  // One index row: u16 path length, u8 gzip, u64 offset, u64 size, 16 characters of hash, path.
  bool open(const wchar_t *path) {
    HANDLE f = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ, nullptr, OPEN_EXISTING, 0, nullptr);
    if (f == INVALID_HANDLE_VALUE) return false;
    LARGE_INTEGER n{};
    GetFileSizeEx(f, &n);
    const uint64_t all = n.QuadPart;
    HANDLE m = CreateFileMappingW(f, nullptr, PAGE_READONLY, 0, 0, nullptr);
    CloseHandle(f);
    if (!m) return false;
    auto base = static_cast<const char *>(MapViewOfFile(m, FILE_MAP_READ, 0, 0, 0));
    CloseHandle(m);  // the view keeps it alive for as long as the game runs
    if (!base || all < 24 || memcmp(base + all - 24, "WGTPACK1", 8)) return false;
    uint64_t at = number(base + all - 16), size = number(base + all - 8);
    if (at > all - 24 || size != all - 24 - at) return false;
    for (const char *p = base + at, *end = p + size; p < end;) {
      if (end - p < 35) return false;
      uint16_t len;
      memcpy(&len, p, 2);
      File v{nullptr, number(p + 11), p[2] != 0, std::string(p + 19, 16)};
      const uint64_t off = number(p + 3);
      if (len > end - p - 35 || off > at || v.size > at - off) return false;
      v.data = base + off;
      files.emplace(std::string(p + 35, len), v);
      p += 35 + len;
    }
    return !files.empty();
  }
  const File *find(const std::string &path) const {
    auto i = files.find(path);
    return i == files.end() ? nullptr : &i->second;
  }

private:
  static uint64_t number(const char *p) {
    uint64_t v;
    memcpy(&v, p, 8);
    return v;
  }
};
