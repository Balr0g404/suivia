<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Push services
    |--------------------------------------------------------------------------
    |
    | Hosts a browser's push subscription may point to ("*" matches any
    | subdomain). The server sends requests to them: never add a host that
    | someone else, or your internal network, could answer for.
    |
    */

    'services' => [
        'fcm.googleapis.com', // Chrome, Edge, Opera, Samsung Internet...
        'jmt17.google.com', // Chrome, seen in the wild but undocumented
        '*.push.services.mozilla.com', // Firefox
        '*.push.apple.com', // Safari
        '*.notify.windows.com', // Edge on Windows
    ],

];
