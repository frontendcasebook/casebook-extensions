export default {
  "errors": [
    {
      "slug": "paste-error-without-learning",
      "says": "Cannot read properties of undefined (reading 'map')",
      "messages": [
        {
          "browser": "Chromium",
          "text": "Cannot read properties of {} (reading '{}')",
          "source": "V8 message-template.h, NonObjectPropertyLoadWithProperty",
          "url": "https://github.com/v8/v8/blob/main/src/common/message-template.h"
        },
        {
          "browser": "Chromium",
          "text": "Cannot read properties of {}",
          "source": "V8 message-template.h, NonObjectPropertyLoad",
          "url": "https://github.com/v8/v8/blob/main/src/common/message-template.h"
        },
        {
          "browser": "Firefox",
          "text": "can't access property {}, {} is {}",
          "source": "SpiderMonkey ErrorNumbers.msg, JSMSG_PROPERTY_FAIL_EXPR",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/js/public/friend/ErrorNumbers.msg"
        },
        {
          "browser": "Firefox",
          "text": "can't access property {} of {}",
          "source": "SpiderMonkey ErrorNumbers.msg, JSMSG_PROPERTY_FAIL",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/js/public/friend/ErrorNumbers.msg"
        },
        {
          "browser": "Firefox",
          "text": "TypeError: {} is undefined",
          "source": "SpiderMonkey ErrorNumbers.msg, JSMSG_UNEXPECTED_TYPE",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/js/public/friend/ErrorNumbers.msg"
        },
        {
          "browser": "Firefox",
          "text": "TypeError: {} is null",
          "source": "SpiderMonkey ErrorNumbers.msg, JSMSG_UNEXPECTED_TYPE",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/js/public/friend/ErrorNumbers.msg"
        },
        {
          "browser": "Safari",
          "text": "{} is not an object (evaluating '{}')",
          "source": "JavaScriptCore ExceptionHelpers.cpp, createNotAnObjectError",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/JavaScriptCore/runtime/ExceptionHelpers.cpp"
        }
      ]
    },
    {
      "slug": "temporal-dead-zone-hooks",
      "says": "Cannot access 'normalize' before initialization",
      "messages": [
        {
          "browser": "Chromium or Safari",
          "text": "Cannot access '{}' before initialization",
          "source": "V8 message-template.h, AccessedUninitializedVariable; JavaScriptCore ExceptionHelpers.cpp, createTDZError",
          "url": "https://github.com/v8/v8/blob/main/src/common/message-template.h"
        },
        {
          "browser": "Firefox",
          "text": "can't access lexical declaration '{}' before initialization",
          "source": "SpiderMonkey ErrorNumbers.msg, JSMSG_UNINITIALIZED_LEXICAL",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/js/public/friend/ErrorNumbers.msg"
        },
        {
          "browser": "Safari",
          "text": "Cannot access uninitialized variable.",
          "source": "JavaScriptCore ExceptionHelpers.cpp, createTDZError",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/JavaScriptCore/runtime/ExceptionHelpers.cpp"
        }
      ]
    },
    {
      "slug": "this-four-rules",
      "says": "this.save is not a function",
      "messages": [
        {
          "browser": "Chromium, Firefox or Safari",
          "text": "this.{} is not a function",
          "source": "V8 message-template.h, CalledNonCallable; SpiderMonkey JSMSG_NOT_FUNCTION; JavaScriptCore ExceptionHelpers.cpp",
          "url": "https://github.com/v8/v8/blob/main/src/common/message-template.h"
        },
        {
          "browser": "Safari",
          "text": "this.{} is not a function. (In '{}', '{}' is {})",
          "source": "JavaScriptCore ExceptionHelpers.cpp, notAFunctionSourceAppender",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/JavaScriptCore/runtime/ExceptionHelpers.cpp"
        }
      ]
    },
    {
      "slug": "promise-chain-errors",
      "says": "SyntaxError about an unexpected <",
      "names": true,
      "messages": [
        {
          "browser": "Chromium",
          "text": "Unexpected token '<', {} is not valid JSON",
          "source": "V8 message-template.h, JsonParseUnexpectedTokenShortString and its variants",
          "url": "https://github.com/v8/v8/blob/main/src/common/message-template.h"
        },
        {
          "browser": "Firefox",
          "text": "JSON.parse: unexpected character at line 1 column 1 of the JSON data",
          "source": "SpiderMonkey ErrorNumbers.msg, JSMSG_JSON_BAD_PARSE, with JSONParser.cpp",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/js/src/vm/JSONParser.cpp"
        },
        {
          "browser": "Safari",
          "text": "JSON Parse error: Unrecognized token '<'",
          "source": "JavaScriptCore LiteralParser.cpp",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/JavaScriptCore/runtime/LiteralParser.cpp"
        }
      ]
    },
    {
      "slug": "promise-chain-errors",
      "says": "unhandledrejection",
      "names": true,
      "messages": [
        {
          "browser": "Safari",
          "text": "Unhandled Promise Rejection: {}",
          "source": "WebCore ScriptExecutionContext.cpp",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/WebCore/dom/ScriptExecutionContext.cpp"
        }
      ]
    },
    {
      "slug": "deploy-skew-chunk-404",
      "says": "Failed to fetch dynamically imported module",
      "messages": [
        {
          "browser": "Chromium",
          "text": "Failed to fetch dynamically imported module: {}",
          "source": "Blink dynamic_module_resolver.cc",
          "url": "https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/script/dynamic_module_resolver.cc"
        },
        {
          "browser": "Firefox",
          "text": "error loading dynamically imported module: {}",
          "source": "SpiderMonkey ErrorNumbers.msg, JSMSG_DYNAMIC_IMPORT_FAILED",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/js/public/friend/ErrorNumbers.msg"
        },
        {
          "browser": "Safari",
          "text": "Importing a module script failed.",
          "source": "WebCore ScriptModuleLoader.cpp",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/WebCore/bindings/js/ScriptModuleLoader.cpp"
        }
      ]
    },
    {
      "slug": "local-storage-quota",
      "says": "QuotaExceededError",
      "names": true,
      "messages": [
        {
          "browser": "Chromium",
          "text": "Setting the value of '{}' exceeded the quota.",
          "source": "Blink storage_area.cc",
          "url": "https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/modules/storage/storage_area.cc"
        },
        {
          "browser": "Firefox or Safari",
          "text": "The quota has been exceeded.",
          "source": "Firefox domerr.msg and WebCore DOMException.cpp, QuotaExceededError",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/base/domerr.msg"
        }
      ]
    },
    {
      "slug": "structured-clone-postmessage",
      "says": "DataCloneError",
      "names": true,
      "messages": [
        {
          "browser": "Chromium or Firefox",
          "text": "{} could not be cloned.",
          "source": "V8 message-template.h, DataCloneError; Firefox StructuredCloneHolder.cpp",
          "url": "https://github.com/v8/v8/blob/main/src/common/message-template.h"
        },
        {
          "browser": "Firefox",
          "text": "The object could not be cloned.",
          "source": "Firefox domerr.msg, DataCloneError",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/base/domerr.msg"
        },
        {
          "browser": "Safari",
          "text": "The object can not be cloned.",
          "source": "WebCore DOMException.cpp, DataCloneError",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/WebCore/dom/DOMException.cpp"
        }
      ]
    },
    {
      "slug": "fetch-race-abort",
      "says": "AbortError",
      "names": true,
      "messages": [
        {
          "browser": "Chromium",
          "text": "signal is aborted without reason",
          "source": "Blink abort_signal.cc",
          "url": "https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/dom/abort_signal.cc"
        },
        {
          "browser": "Safari",
          "text": "Fetch is aborted",
          "source": "WebCore FetchResponse.cpp",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/fetch/FetchResponse.cpp"
        },
        {
          "browser": "Firefox or Safari",
          "text": "The operation was aborted.",
          "source": "Firefox domerr.msg and WebCore DOMException.cpp, AbortError",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/base/domerr.msg"
        }
      ]
    },
    {
      "slug": "fetch-race-abort",
      "says": "TimeoutError",
      "names": true,
      "messages": [
        {
          "browser": "Chromium",
          "text": "signal timed out",
          "source": "Blink abort_signal.cc",
          "url": "https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/dom/abort_signal.cc"
        },
        {
          "browser": "Firefox or Safari",
          "text": "The operation timed out.",
          "source": "Firefox domerr.msg and WebCore DOMException.cpp, TimeoutError",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/base/domerr.msg"
        }
      ]
    },
    {
      "slug": "csp-inline-script",
      "says": "violates the following Content Security Policy directive",
      "messages": [
        {
          "browser": "Chromium",
          "text": "Executing inline script violates the following Content Security Policy directive '{}'",
          "source": "Blink csp_directive_list.cc",
          "url": "https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/frame/csp/csp_directive_list.cc"
        },
        {
          "browser": "Chromium",
          "text": "Executing inline event handler violates the following Content Security Policy directive '{}'",
          "source": "Blink csp_directive_list.cc",
          "url": "https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/frame/csp/csp_directive_list.cc"
        },
        {
          "browser": "Chromium, older versions",
          "text": "Refused to execute inline script because it violates the following Content Security Policy directive: {}",
          "source": "Blink csp_directive_list.cc, Chromium 120",
          "url": "https://github.com/chromium/chromium/blob/120.0.6099.0/third_party/blink/renderer/core/frame/csp/csp_directive_list.cc"
        },
        {
          "browser": "Chromium, older versions",
          "text": "Refused to execute inline event handler because it violates the following Content Security Policy directive: {}",
          "source": "Blink csp_directive_list.cc, Chromium 120",
          "url": "https://github.com/chromium/chromium/blob/120.0.6099.0/third_party/blink/renderer/core/frame/csp/csp_directive_list.cc"
        },
        {
          "browser": "Firefox",
          "text": "The page’s settings blocked an inline script ({}) from being executed because it violates the following directive: “{}”",
          "source": "Firefox csp.ftl, csp-inline-script-violation",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/locales/en-US/dom/csp.ftl"
        },
        {
          "browser": "Firefox",
          "text": "The page’s settings would block an inline script ({}) from being executed because it violates the following directive: “{}”",
          "source": "Firefox csp.ftl, csp-report-only-inline-script-violation",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/locales/en-US/dom/csp.ftl"
        },
        {
          "browser": "Firefox",
          "text": "The page’s settings blocked an event handler ({}) from being executed because it violates the following directive: “{}”",
          "source": "Firefox csp.ftl, csp-event-handler-violation",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/locales/en-US/dom/csp.ftl"
        },
        {
          "browser": "Firefox",
          "text": "The page’s settings would block an event handler ({}) from being executed because it violates the following directive: “{}”",
          "source": "Firefox csp.ftl, csp-report-only-event-handler-violation",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/locales/en-US/dom/csp.ftl"
        },
        {
          "browser": "Safari",
          "text": "Refused to execute a script because its hash, its nonce, or 'unsafe-inline' {} of the Content Security Policy.",
          "source": "WebCore ContentSecurityPolicy.cpp, allowInlineScript",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/csp/ContentSecurityPolicy.cpp"
        },
        {
          "browser": "Safari",
          "text": "Refused to execute a script for an inline event handler because 'unsafe-inline' {} of the Content Security Policy.",
          "source": "WebCore ContentSecurityPolicy.cpp, allowInlineEventHandlers",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/csp/ContentSecurityPolicy.cpp"
        }
      ]
    },
    {
      "slug": "clickjacking-frame-ancestors",
      "says": "Refused to display",
      "messages": [
        {
          "browser": "Chromium or Safari",
          "text": "Refused to display '{}' in a frame because it set 'X-Frame-Options' to '{}'.",
          "source": "Chromium ancestor_throttle.cc; WebCore DocumentLoader.cpp",
          "url": "https://github.com/chromium/chromium/blob/main/content/browser/renderer_host/ancestor_throttle.cc"
        },
        {
          "browser": "Chromium",
          "text": "Refused to display '{}' in a frame because it set multiple 'X-Frame-Options' headers with conflicting values",
          "source": "Chromium ancestor_throttle.cc",
          "url": "https://github.com/chromium/chromium/blob/main/content/browser/renderer_host/ancestor_throttle.cc"
        },
        {
          "browser": "Chromium",
          "text": "Framing '{}' violates the following {}Content Security Policy directive: \"frame-ancestors{}\"",
          "source": "Chromium network service content_security_policy.cc",
          "url": "https://github.com/chromium/chromium/blob/main/services/network/public/cpp/content_security_policy/content_security_policy.cc"
        },
        {
          "browser": "Chromium, older versions",
          "text": "Refused to frame '{}' because an ancestor violates the following Content Security Policy directive: \"{}\".",
          "source": "Chromium network service content_security_policy.cc, Chromium 120",
          "url": "https://github.com/chromium/chromium/blob/120.0.6099.0/services/network/public/cpp/content_security_policy/content_security_policy.cc"
        },
        {
          "browser": "Firefox",
          "text": "blocked the loading of a resource (frame-ancestors) at {} because it violates the following directive: “frame-ancestors{}”",
          "source": "Firefox csp.ftl, csp-generic-violation",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/locales/en-US/dom/csp.ftl"
        },
        {
          "browser": "Firefox",
          "text": "would block the loading of a resource (frame-ancestors) at {} because it violates the following directive: “frame-ancestors{}”",
          "source": "Firefox csp.ftl, csp-report-only-generic-violation",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/locales/en-US/dom/csp.ftl"
        },
        {
          "browser": "Firefox",
          "text": "The loading of “{}” in a frame is denied by “X-Frame-Options“ directive set to “{}“.",
          "source": "Firefox security.properties, XFrameOptionsDeny",
          "url": "https://github.com/mozilla-firefox/firefox/blob/main/dom/locales/en-US/chrome/security/security.properties"
        },
        {
          "browser": "Safari",
          "text": "Refused to load {} because it does not appear in the frame-ancestors directive of the Content Security Policy.",
          "source": "WebCore ContentSecurityPolicy.cpp, allowFrameAncestors",
          "url": "https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/csp/ContentSecurityPolicy.cpp"
        }
      ]
    }
  ],
  "signatures": [
    {
      "match": "Failed to fetch dynamically imported module",
      "slug": "deploy-skew-chunk-404"
    },
    {
      "match": "Loading chunk",
      "slug": "service-worker-stale"
    },
    {
      "match": "Minified React error #418",
      "slug": "hydration-two-trees"
    },
    {
      "match": "Hydration failed",
      "slug": "hydration-two-trees"
    },
    {
      "match": "Content Security Policy directive",
      "slug": "csp-inline-script"
    },
    {
      "match": "DataCloneError",
      "slug": "structured-clone-postmessage"
    },
    {
      "match": "ResizeObserver loop",
      "slug": "resize-observer-loop"
    },
    {
      "match": "QuotaExceededError",
      "slug": "local-storage-quota"
    },
    {
      "match": "AbortError",
      "slug": "fetch-race-abort"
    },
    {
      "match": "Uncaught (in promise)",
      "slug": "promise-chain-errors"
    }
  ]
};
