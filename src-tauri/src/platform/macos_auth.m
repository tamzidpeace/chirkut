#import <Foundation/Foundation.h>
#import <LocalAuthentication/LocalAuthentication.h>
#include <dispatch/dispatch.h>

int kagoz_authenticate_device_owner(const char *reason_utf8) {
    @autoreleasepool {
        LAContext *ctx = [[LAContext alloc] init];
        NSError *canEvalError = nil;
        if (![ctx canEvaluatePolicy:LAPolicyDeviceOwnerAuthentication error:&canEvalError]) {
            return 0;
        }

        NSString *reason = reason_utf8 != NULL
            ? [NSString stringWithUTF8String:reason_utf8]
            : @"Unlock your Chirkut note";
        if (reason == nil || [reason length] == 0) {
            reason = @"Unlock your Chirkut note";
        }

        __block BOOL authSuccess = NO;
        dispatch_semaphore_t sem = dispatch_semaphore_create(0);

        [ctx evaluatePolicy:LAPolicyDeviceOwnerAuthentication
            localizedReason:reason
                      reply:^(BOOL success, NSError * _Nullable error) {
            (void)error;
            authSuccess = success;
            dispatch_semaphore_signal(sem);
        }];

        dispatch_semaphore_wait(sem, DISPATCH_TIME_FOREVER);
        return authSuccess ? 1 : 0;
    }
}
