// 仅在开启特效时读取鼠标按钮和固定组合键，不接收输入文本。
#define NAPI_VERSION 8
#include <node_api.h>
#import <AppKit/AppKit.h>
#import <CoreGraphics/CoreGraphics.h>

static napi_value poll(napi_env env,napi_callback_info info) {
    napi_value args[2],result;
    size_t count=2;
    bool clicks=false,keys=false;
    napi_get_cb_info(env,info,&count,args,NULL,NULL);
    if(count==2){
        napi_get_value_bool(env,args[0],&clicks);
        napi_get_value_bool(env,args[1],&keys);
    }
    uint32_t flags=clicks?([NSEvent pressedMouseButtons]&3):0;
    if(keys && ([NSEvent modifierFlags]&NSEventModifierFlagCommand)){
        // 仅支持与复制、剪切、粘贴、全选、保存、撤销、查找、打印相关的组合。
        const uint16_t codes[]={8,7,9,0,1,6,3,35};
        for(int i=0;i<8;i++){
            if(CGEventSourceKeyState(kCGEventSourceStateCombinedSessionState,codes[i])){
                flags|=(i+1)<<2;
                if([NSEvent modifierFlags]&NSEventModifierFlagShift)flags|=64;
                break;
            }
        }
    }
    napi_create_uint32(env,flags,&result);
    return result;
}

NAPI_MODULE_INIT(){
    napi_value result;
    napi_create_function(env,"poll",NAPI_AUTO_LENGTH,poll,NULL,&result);
    return result;
}
