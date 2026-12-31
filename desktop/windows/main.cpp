// We're Getting There as a Windows program. A plain Win32 window shows the game with WebView2, the browser engine that
// comes with Windows, and server.cpp hands it the files packed in this exe. No Electron, no Node, nothing to install.
#include "server.h"
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <WebView2.h>
#include <atomic>
#include <cstdio>

namespace {
constexpr wchar_t TITLE[] = L"We\u2019re Getting There", CLASS[] = L"WereGettingThere", HOME[] = L"http://philly.localhost:8124/";
constexpr UINT_PTR CLOSING = 1, CHECK = 2;

Pack pack;
HWND window;
ICoreWebView2Controller *controller;
ICoreWebView2 *view;
bool leaving, full;
WINDOWPLACEMENT before{sizeof before};
std::wstring smoke;  // --smoke DIR: play by itself for a moment, leave pictures and a report in DIR
int step, waited;

// WebView2 calls back through COM objects. ON(Handler, IID, function) makes one from a function.
template <class I, class M> struct Callback;
template <class I, class... A> struct Callback<I, HRESULT (STDMETHODCALLTYPE I::*)(A...)> {
  template <class F> struct Object final : I {
    std::atomic<ULONG> refs{1};
    const IID &iid;
    F f;
    Object(const IID &i, F g) : iid(i), f(std::move(g)) {}
    virtual ~Object() = default;
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID r, void **out) override {
      if (!out) return E_POINTER;
      *out = r == IID_IUnknown || r == iid ? static_cast<I *>(this) : nullptr;
      if (!*out) return E_NOINTERFACE;
      AddRef();
      return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return ++refs; }
    ULONG STDMETHODCALLTYPE Release() override {
      const ULONG n = --refs;
      if (!n) delete this;
      return n;
    }
    HRESULT STDMETHODCALLTYPE Invoke(A... a) override { f(a...); return S_OK; }
  };
};
template <class I> struct Held {  // lets go of it when the call is over
  I *p;
  ~Held() { if (p) p->Release(); }
  operator I *() const { return p; }
};
template <class I, class F> Held<I> on(const IID &iid, F f) {
  return {new typename Callback<I, decltype(&I::Invoke)>::template Object<F>(iid, std::move(f))};
}
#define ON(I, ...) on<I>(IID_##I, __VA_ARGS__)

struct Text {  // a string WebView2 gave us to free
  wchar_t *p = nullptr;
  ~Text() { CoTaskMemFree(p); }
  std::wstring_view get() const { return p ? p : L""; }
};

std::wstring folder() {
  wchar_t *p = nullptr;
  std::wstring r;
  if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_LocalAppData, KF_FLAG_CREATE, nullptr, &p))) r = p;
  CoTaskMemFree(p);
  if (r.empty()) return r;
  r += L"\\Were Getting There";
  CreateDirectoryW(r.c_str(), nullptr);
  return r;
}
bool write(const std::wstring &path, const void *data, size_t n) {
  HANDLE f = CreateFileW(path.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS, 0, nullptr);
  if (f == INVALID_HANDLE_VALUE) return false;
  DWORD done = 0;
  const bool ok = WriteFile(f, data, static_cast<DWORD>(n), &done, nullptr) && done == n;
  CloseHandle(f);
  return ok;
}
[[noreturn]] void quit(const std::wstring &why, const wchar_t *link = nullptr) {
  if (!smoke.empty()) { write(smoke + L"\\error.txt", why.data(), why.size() * 2); ExitProcess(1); }
  if (MessageBoxW(window, why.c_str(), TITLE, (link ? MB_YESNO : MB_OK) | MB_ICONWARNING) == IDYES && link)
    ShellExecuteW(nullptr, L"open", link, nullptr, nullptr, SW_SHOWNORMAL);
  ExitProcess(1);
}
std::wstring code(HRESULT r) {
  wchar_t t[32];
  swprintf(t, 32, L" (0x%08lX)", static_cast<unsigned long>(r));
  return t;
}

void fit() {
  RECT r;
  GetClientRect(window, &r);
  if (controller) controller->put_Bounds(r);
}
void fullscreen(bool want) {
  if (want == full) return;
  full = want;
  const LONG_PTR style = GetWindowLongPtrW(window, GWL_STYLE);
  if (full) {
    MONITORINFO m{sizeof m};
    GetWindowPlacement(window, &before);
    GetMonitorInfoW(MonitorFromWindow(window, MONITOR_DEFAULTTONEAREST), &m);
    SetWindowLongPtrW(window, GWL_STYLE, style & ~WS_OVERLAPPEDWINDOW);
    SetWindowPos(window, HWND_TOP, m.rcMonitor.left, m.rcMonitor.top, m.rcMonitor.right - m.rcMonitor.left, m.rcMonitor.bottom - m.rcMonitor.top, SWP_NOOWNERZORDER | SWP_FRAMECHANGED);
  } else {
    SetWindowLongPtrW(window, GWL_STYLE, style | WS_OVERLAPPEDWINDOW);
    SetWindowPlacement(window, &before);
    SetWindowPos(window, nullptr, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_FRAMECHANGED);
  }
}
bool ours(std::wstring_view url) { return url.substr(0, wcslen(HOME)) == HOME || url == L"about:blank"; }
// Links to other sites open in the player's own browser.
void outside(std::wstring_view url) {
  if (url.substr(0, 8) == L"https://" || url.substr(0, 7) == L"http://")
    ShellExecuteW(window, L"open", std::wstring(url).c_str(), nullptr, nullptr, SW_SHOWNORMAL);
}

/* ---- --smoke: the check the build server runs on a real Windows ---- */
void picture(const wchar_t *name, void (*then)()) {
  IStream *s = nullptr;
  if (FAILED(SHCreateStreamOnFileEx((smoke + L"\\" + name).c_str(), STGM_CREATE | STGM_WRITE, FILE_ATTRIBUTE_NORMAL, TRUE, nullptr, &s))) return then();
  view->CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG, s, ON(ICoreWebView2CapturePreviewCompletedHandler, [s, then](HRESULT) { s->Release(); then(); }));
}
void test() {
  static constexpr const wchar_t *LOOK = LR"JS((() => {
    const w = window.__smoke ||= { errors: [], from: performance.now() };
    if (!w.on) { w.on = 1; addEventListener('error', e => w.errors.push(String(e.error?.stack || e.message).slice(0, 600))); }
    let gl = ''; try { gl = Game.R ? '' : ''; const c = document.createElement('canvas').getContext('webgl2'), x = c.getExtension('WEBGL_debug_renderer_info'); gl = w.gl ||= x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'webgl2'; } catch (e) { gl = 'none: ' + e.message; }
    const load = document.getElementById('load');
    return { ready: typeof Game === 'object' && !!load && load.style.display === 'none', mode: typeof Game === 'object' ? Game.mode : '', playing: typeof Game === 'object' && !!Game.space && Game.playing(),
      time: typeof U === 'object' ? U.time.value : 0, saved: !!localStorage.getItem('wgt'), secure: isSecureContext, lock: 'requestPointerLock' in document.body, gl, agent: navigator.userAgent, seconds: Math.round(performance.now() / 1000), errors: w.errors };
  })())JS";
  view->ExecuteScript(LOOK, ON(ICoreWebView2ExecuteScriptCompletedHandler, [](HRESULT, LPCWSTR json) {
    const std::wstring_view j = json ? json : L"";
    auto has = [&](const wchar_t *t) { return j.find(t) != j.npos; };
    auto report = [&](const wchar_t *name) { std::string a; for (wchar_t c : j) a += c < 128 ? static_cast<char>(c) : '?'; write(smoke + L"\\" + name, a.data(), a.size()); };
    if (++waited > 280) { report(L"timeout.json"); leaving = true; DestroyWindow(window); return; }
    if (step == 0 && has(L"\"ready\":true")) {
      step = 1;
      report(L"title.json");
      picture(L"title.png", [] { view->ExecuteScript(L"typeof Open9==='object'&&(Game.save.open9={step:9}),Game.begin(false)", nullptr); step = 2; waited = 0; });
    } else if (step == 2 && has(L"\"playing\":true") && waited > 25) {
      step = 3;
      report(L"play.json");
      picture(L"play.png", [] { PostMessageW(window, WM_CLOSE, 0, 0); });
    }
  }));
}

void shown() {
  ICoreWebView2Settings *s = nullptr;
  if (SUCCEEDED(view->get_Settings(&s))) {
    s->put_AreDefaultContextMenusEnabled(FALSE);
    s->put_AreDevToolsEnabled(FALSE);
    s->put_IsStatusBarEnabled(FALSE);
    s->put_IsZoomControlEnabled(FALSE);
    ICoreWebView2Settings3 *t = nullptr;  // Ctrl+R, Ctrl+F, F5 and the like are the game's keys
    if (SUCCEEDED(s->QueryInterface(IID_ICoreWebView2Settings3, reinterpret_cast<void **>(&t)))) { t->put_AreBrowserAcceleratorKeysEnabled(FALSE); t->Release(); }
    s->Release();
  }
  EventRegistrationToken k;
  view->add_NavigationStarting(ON(ICoreWebView2NavigationStartingEventHandler, [](ICoreWebView2 *, ICoreWebView2NavigationStartingEventArgs *e) {
    Text u;
    e->get_Uri(&u.p);
    if (!ours(u.get())) { e->put_Cancel(TRUE); outside(u.get()); }
  }), &k);
  view->add_NewWindowRequested(ON(ICoreWebView2NewWindowRequestedEventHandler, [](ICoreWebView2 *, ICoreWebView2NewWindowRequestedEventArgs *e) {
    Text u;
    e->get_Uri(&u.p);
    e->put_Handled(TRUE);
    outside(u.get());
  }), &k);
  view->add_NavigationCompleted(ON(ICoreWebView2NavigationCompletedEventHandler, [](ICoreWebView2 *, ICoreWebView2NavigationCompletedEventArgs *) {
    if (leaving) DestroyWindow(window);
  }), &k);
  view->add_ContainsFullScreenElementChanged(ON(ICoreWebView2ContainsFullScreenElementChangedEventHandler, [](ICoreWebView2 *v, IUnknown *) {
    BOOL f = FALSE;
    v->get_ContainsFullScreenElement(&f);
    fullscreen(f);
  }), &k);
  view->add_ProcessFailed(ON(ICoreWebView2ProcessFailedEventHandler, [](ICoreWebView2 *v, ICoreWebView2ProcessFailedEventArgs *e) {
    COREWEBVIEW2_PROCESS_FAILED_KIND kind;
    if (FAILED(e->get_ProcessFailedKind(&kind))) return;
    if (kind == COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED) quit(L"The game\u2019s picture stopped working. Your ride was saved at the last stop. Start the game again to go on.");
    if (kind == COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED) v->Reload();
  }), &k);
  controller->add_AcceleratorKeyPressed(ON(ICoreWebView2AcceleratorKeyPressedEventHandler, [](ICoreWebView2Controller *, ICoreWebView2AcceleratorKeyPressedEventArgs *e) {
    UINT key = 0;
    COREWEBVIEW2_KEY_EVENT_KIND kind;
    e->get_VirtualKey(&key);
    e->get_KeyEventKind(&kind);
    if (key != VK_F11) return;
    e->put_Handled(TRUE);
    if (kind == COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN) fullscreen(!full);
  }), &k);
  fit();
  view->Navigate(HOME);
  controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
  if (!smoke.empty()) SetTimer(window, CHECK, 1000, nullptr);
}

void start() {
  const std::wstring data = folder();
  const File *dll = pack.find("@WebView2Loader.dll");
  if (data.empty() || !dll) quit(L"The game could not open its folder in your local app data.");
  // The one file that has to be on disk: Microsoft's small library that finds WebView2.
  const std::wstring lib = data + L"\\WebView2Loader-" + std::wstring(dll->tag.begin(), dll->tag.end()) + L".dll";
  write(lib, dll->data, dll->size);  // fails while another copy has it loaded, and then it is there already
  HMODULE m = LoadLibraryExW(lib.c_str(), nullptr, LOAD_WITH_ALTERED_SEARCH_PATH);
  using Create = HRESULT(STDAPICALLTYPE *)(PCWSTR, PCWSTR, ICoreWebView2EnvironmentOptions *, ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *);
  auto create = m ? reinterpret_cast<Create>(reinterpret_cast<void *>(GetProcAddress(m, "CreateCoreWebView2EnvironmentWithOptions"))) : nullptr;
  if (!create) quit(L"The game could not load WebView2Loader.dll.");
  // Music without a click first, and the fast graphics card on laptops with two.
  std::wstring flags = L"--autoplay-policy=no-user-gesture-required --force_high_performance_gpu";
  wchar_t more[1024];
  const DWORD n = GetEnvironmentVariableW(L"WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", more, 1024);
  if (n && n < 1024) flags += std::wstring(L" ") + more;
  SetEnvironmentVariableW(L"WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", flags.c_str());
  const HRESULT r = create(nullptr, (data + L"\\Player").c_str(), nullptr, ON(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler, [](HRESULT r, ICoreWebView2Environment *env) {
    if (FAILED(r) || !env) quit(L"WebView2 did not start." + code(r));
    r = env->CreateCoreWebView2Controller(window, ON(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler, [](HRESULT r, ICoreWebView2Controller *c) {
      if (FAILED(r) || !c) quit(L"WebView2 did not start." + code(r));
      controller = c;
      c->AddRef();
      ICoreWebView2Controller2 *d = nullptr;
      if (SUCCEEDED(c->QueryInterface(IID_ICoreWebView2Controller2, reinterpret_cast<void **>(&d)))) { d->put_DefaultBackgroundColor({255, 0x10, 0x1e, 0x30}); d->Release(); }
      if (FAILED(c->get_CoreWebView2(&view))) quit(L"WebView2 did not start.");
      shown();
    }));
    if (FAILED(r)) quit(L"WebView2 did not start." + code(r));
  }));
  if (r == HRESULT_FROM_WIN32(ERROR_FILE_NOT_FOUND))
    quit(L"The game needs Microsoft Edge WebView2. Windows 11 has it, but this computer does not yet.\n\nOpen Microsoft\u2019s download page?", L"https://developer.microsoft.com/microsoft-edge/webview2/#download");
  if (FAILED(r)) quit(L"WebView2 did not start." + code(r));
}

LRESULT CALLBACK proc(HWND w, UINT m, WPARAM a, LPARAM b) {
  switch (m) {
    case WM_SIZE:
      if (controller) controller->put_IsVisible(a != SIZE_MINIMIZED);
      fit();
      return 0;
    case WM_MOVE: if (controller) controller->NotifyParentWindowPositionChanged(); return 0;
    case WM_SETFOCUS: if (controller) controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC); return 0;
    case WM_DPICHANGED: {
      const RECT &r = *reinterpret_cast<RECT *>(b);
      SetWindowPos(w, nullptr, r.left, r.top, r.right - r.left, r.bottom - r.top, SWP_NOZORDER | SWP_NOACTIVATE);
      return 0;
    }
    case WM_GETMINMAXINFO: reinterpret_cast<MINMAXINFO *>(b)->ptMinTrackSize = {640, 420}; return 0;
    case WM_KEYDOWN: if (a == VK_F11) fullscreen(!full); return 0;
    case WM_CLOSE:
      // Leaving the page makes the game save. Then the window goes, at the latest after two seconds.
      if (leaving || !view) { DestroyWindow(w); return 0; }
      leaving = true;
      SetTimer(w, CLOSING, 2000, nullptr);
      if (FAILED(view->Navigate(L"about:blank"))) DestroyWindow(w);
      return 0;
    case WM_TIMER:
      if (a == CLOSING) DestroyWindow(w);
      else if (a == CHECK && view && !leaving) test();
      return 0;
    case WM_DESTROY:
      if (controller) controller->Close();  // writes the save to disk
      PostQuitMessage(0);
      return 0;
  }
  return DefWindowProcW(w, m, a, b);
}
}  // namespace

int WINAPI wWinMain(HINSTANCE app, HINSTANCE, PWSTR, int show) {
  int argc = 0;
  wchar_t **argv = CommandLineToArgvW(GetCommandLineW(), &argc);
  const std::wstring mode = argc > 1 ? argv[1] : L"";
  if (mode == L"--smoke" && argc > 2) smoke = argv[2];

  // Started twice: show the one that runs.
  CreateMutexW(nullptr, FALSE, L"Local\\WereGettingThere");
  if (GetLastError() == ERROR_ALREADY_EXISTS) {
    if (HWND w = FindWindowW(CLASS, nullptr)) { if (IsIconic(w)) ShowWindow(w, SW_RESTORE); SetForegroundWindow(w); }
    return 0;
  }
  std::wstring self(32768, 0);
  self.resize(GetModuleFileNameW(nullptr, self.data(), static_cast<DWORD>(self.size())));
  if (!pack.open(self.c_str())) quit(L"The game\u2019s files are missing from this program. Download it again.");
  if (!startServer(pack)) quit(L"Another program is using port 8124. Close it, then start the game again.");
  if (mode == L"--serve") Sleep(INFINITE);  // files only, for tests

  if (FAILED(CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED))) return 1;
  WNDCLASSEXW c{};
  c.cbSize = sizeof c;
  c.lpfnWndProc = proc;
  c.hInstance = app;
  c.hIcon = c.hIconSm = LoadIconW(app, MAKEINTRESOURCEW(1));
  c.hCursor = LoadCursorW(nullptr, IDC_ARROW);
  c.hbrBackground = CreateSolidBrush(RGB(0x10, 0x1e, 0x30));
  c.lpszClassName = CLASS;
  RegisterClassExW(&c);
  const UINT dpi = GetDpiForSystem();
  window = CreateWindowExW(0, CLASS, TITLE, WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT, MulDiv(1360, dpi, 96), MulDiv(820, dpi, 96), nullptr, nullptr, app, nullptr);
  if (!window) return 1;
  ShowWindow(window, show);
  start();
  MSG m;
  while (GetMessageW(&m, nullptr, 0, 0) > 0) {
    TranslateMessage(&m);
    DispatchMessageW(&m);
  }
  return 0;
}
