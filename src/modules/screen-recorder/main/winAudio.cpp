// Windows 10 20348 及以上：只采集用户指定窗口所属进程树的音频。失败时绝不切换到全局回环。
#define NOMINMAX
#include <windows.h>
#include <mmdeviceapi.h>
#include <audioclient.h>
#include <audioclientactivationparams.h>
#include <wrl.h>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <vector>

using namespace Microsoft::WRL;

class Activation final : public RuntimeClass<RuntimeClassFlags<ClassicCom>,
    IActivateAudioInterfaceCompletionHandler, FtmBase> {
public:
    HANDLE ready = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    ComPtr<IAudioClient> client;

    ~Activation() {
        if (ready) CloseHandle(ready);
    }

    HRESULT STDMETHODCALLTYPE ActivateCompleted(IActivateAudioInterfaceAsyncOperation *operation) override {
        ComPtr<IUnknown> result;
        HRESULT status = E_FAIL;
        if (SUCCEEDED(operation->GetActivateResult(&status, &result)) && SUCCEEDED(status) && result)
            result.As(&client);
        SetEvent(ready);
        return S_OK;
    }
};

// 主进程通过子进程的标准输入维持会话。即使目标应用保持静音也能发现主进程已退出。
static DWORD WINAPI watchParent(LPVOID closed) {
    char byte;
    DWORD count;
    while (ReadFile(GetStdHandle(STD_INPUT_HANDLE), &byte, 1, &count, nullptr) && count) {}
    SetEvent(closed);
    return 0;
}

static bool sendSamples(const std::vector<float>& samples) {
    const BYTE *bytes = reinterpret_cast<const BYTE *>(samples.data());
    DWORD left = static_cast<DWORD>(samples.size() * sizeof(float));
    while (left) {
        DWORD sent = 0;
        if (!WriteFile(GetStdHandle(STD_OUTPUT_HANDLE), bytes, left, &sent, nullptr) || !sent)
            return false;
        bytes += sent;
        left -= sent;
    }
    return true;
}

static bool capture(IAudioClient *client, HANDLE closed, HWND window, DWORD pid) {
    WAVEFORMATEX format = {};
    format.wFormatTag = WAVE_FORMAT_PCM;
    format.nSamplesPerSec = 48000;
    format.nChannels = 2;
    format.wBitsPerSample = 16;
    format.nBlockAlign = 4;
    format.nAvgBytesPerSec = format.nSamplesPerSec * format.nBlockAlign;

    const DWORD flags = AUDCLNT_STREAMFLAGS_LOOPBACK | AUDCLNT_STREAMFLAGS_EVENTCALLBACK |
                        AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM;
    ComPtr<IAudioCaptureClient> stream;
    if (FAILED(client->Initialize(AUDCLNT_SHAREMODE_SHARED, flags, 0, 0, &format, nullptr)) ||
        FAILED(client->GetService(IID_PPV_ARGS(&stream)))) return false;
    HANDLE events[] = {closed, CreateEventW(nullptr, FALSE, FALSE, nullptr)};
    if (!events[1] || FAILED(client->SetEventHandle(events[1])) || FAILED(client->Start()))
        return false;

    std::fputs("READY\n", stderr);
    std::fflush(stderr);
    std::vector<float> mono;
    for (;;) {
        const DWORD event = WaitForMultipleObjects(2, events, FALSE, 500);
        if (event == WAIT_OBJECT_0) return true;
        DWORD owner = 0;
        if (!GetWindowThreadProcessId(window, &owner) || owner != pid) return false;
        if (event == WAIT_TIMEOUT) continue;
        if (event != WAIT_OBJECT_0 + 1) return false;
        for (;;) {
            UINT32 frames = 0;
            DWORD status = 0;
            BYTE *buffer = nullptr;
            const HRESULT hr = stream->GetBuffer(&buffer, &frames, &status, nullptr, nullptr);
            if (hr == AUDCLNT_S_BUFFER_EMPTY) break;
            if (FAILED(hr)) return false;
            mono.assign(frames, 0.0f);
            // 先将两声道等权缩混为 48 kHz 单声道浮点，再交还 WASAPI 缓冲区。
            if (buffer && !(status & AUDCLNT_BUFFERFLAGS_SILENT)) {
                const auto *pcm = reinterpret_cast<const int16_t *>(buffer);
                for (UINT32 i = 0; i < frames; ++i)
                    mono[i] = (pcm[2 * i] + pcm[2 * i + 1]) / 65536.0f;
            }
            if (FAILED(stream->ReleaseBuffer(frames)) || !sendSamples(mono)) return false;
        }
    }
}

static int run(HWND window) {
    DWORD pid = 0;
    if (!GetWindowThreadProcessId(window, &pid) || !pid) return 2;

    const HANDLE closed = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    if (!closed) return 3;
    const HANDLE watcher = CreateThread(nullptr, 0, watchParent, closed, 0, nullptr);
    if (!watcher) return 3;
    CloseHandle(watcher);

    const auto handler = Make<Activation>();
    if (!handler || !handler->ready) return 4;
    AUDIOCLIENT_ACTIVATION_PARAMS request = {};
    request.ActivationType = AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK;
    request.ProcessLoopbackParams.TargetProcessId = pid;
    request.ProcessLoopbackParams.ProcessLoopbackMode = PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE;

    PROPVARIANT params = {};
    params.vt = VT_BLOB;
    params.blob.cbSize = sizeof(request);
    params.blob.pBlobData = reinterpret_cast<BYTE *>(&request);
    ComPtr<IActivateAudioInterfaceAsyncOperation> operation;
    if (FAILED(ActivateAudioInterfaceAsync(VIRTUAL_AUDIO_DEVICE_PROCESS_LOOPBACK,
        __uuidof(IAudioClient), &params, handler.Get(), &operation))) return 5;
    const HANDLE events[] = {closed, handler->ready};
    if (WaitForMultipleObjects(2, events, FALSE, 10000) != WAIT_OBJECT_0 + 1 || !handler->client)
        return 6;

    const bool success = capture(handler->client.Get(), closed, window, pid);
    handler->client->Stop();
    return success ? 0 : 7;
}

int main(int argc, char **argv) {
    if (argc != 2) return 1;
    char *end = nullptr;
    const auto id = std::strtoull(argv[1], &end, 10);
    if (!id || *end || id > UINTPTR_MAX || FAILED(CoInitializeEx(nullptr, COINIT_MULTITHREADED)))
        return 1;
    const int code = run(reinterpret_cast<HWND>(static_cast<uintptr_t>(id)));
    CoUninitialize();
    return code;
}
