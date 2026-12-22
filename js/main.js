(function () {
    const THEMES = ["blue", "teal", "green", "white", "purple", "mint"];
    const NODE_META = {
        home: {
            id: "home",
            ip: "127.0.0.1",
            name: "Na7aIV-PC",
            path: "index.html",
            folder: "/home",
            blurb: "Local machine. Admin access confirmed.",
            ports: [
                ["22", "SSH", "OPEN"],
                ["80", "HTTP", "OPEN"],
                ["443", "HTTPS", "OPEN"]
            ]
        },
        blog: {
            id: "blog",
            ip: "10.4.22.8",
            name: "LOG-SERVER",
            path: "views/About.html",
            folder: "/log",
            blurb: "Remote log host. Shell acquired.",
            ports: [
                ["22", "SSH", "OPEN"],
                ["80", "HTTP", "OPEN"],
                ["1433", "MSSQL", "CLOSED"]
            ]
        },
        contacts: {
            id: "contacts",
            ip: "10.4.22.19",
            name: "COMMS-NODE",
            path: "views/Contacts.html",
            folder: "/mail",
            blurb: "Communications relay. Mail daemon listening.",
            ports: [
                ["25", "SMTP", "OPEN"],
                ["110", "POP3", "OPEN"],
                ["443", "HTTPS", "OPEN"]
            ]
        },
        github: {
            id: "github",
            ip: "140.82.112.3",
            name: "GITHUB",
            external: "https://github.com/Na7aIV",
            folder: "/srv",
            blurb: "Public code host. External uplink.",
            ports: [
                ["22", "SSH", "OPEN"],
                ["443", "HTTPS", "OPEN"]
            ]
        }
    };

    const NODE_LAYOUT = {
        home: { x: 28, y: 52 },
        blog: { x: 62, y: 30 },
        contacts: { x: 74, y: 68 },
        github: { x: 44, y: 22 }
    };

    const state = {
        root: "",
        nodeId: "home",
        files: [],
        openFile: null,
        history: [],
        historyIndex: -1,
        ram: 38,
        audio: null
    };

    document.addEventListener("DOMContentLoaded", init);

    function init() {
        state.root = document.body.dataset.root || "";
        state.nodeId = document.body.dataset.node || "home";
        applySavedTheme();
        collectFiles();

        mountOs();
        bindOs();
        startClockFallback();
        bootSequence();
        syncTinyScreen();
    }

    function collectFiles() {
        const articles = document.querySelectorAll("#payload article[data-file]");
        state.files = Array.from(articles).map(function (article) {
            return {
                name: article.dataset.file,
                title: article.dataset.title || article.dataset.file,
                kind: article.dataset.kind || "txt",
                html: article.innerHTML
            };
        });
    }

    function applySavedTheme() {
        const saved = localStorage.getItem("na7aiv-theme");
        const theme = THEMES.indexOf(saved) >= 0 ? saved : "blue";
        document.documentElement.setAttribute("data-theme", theme);
    }

    function currentTheme() {
        return document.documentElement.getAttribute("data-theme") || "blue";
    }

    function setTheme(theme) {
        if (THEMES.indexOf(theme) < 0) {
            return false;
        }
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("na7aiv-theme", theme);
        return true;
    }

    function cycleTheme() {
        const next = THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length];
        setTheme(next);
        toast("THEME // " + next.toUpperCase());
        print("x-server.sys rewritten. Theme set to " + next + ".", "t-ok");
        beep(520, 0.05);
    }

    function hrefFor(nodeId) {
        const node = NODE_META[nodeId];
        if (!node || !node.path) {
            return null;
        }
        return state.root + node.path;
    }

    function formatSystemUTC() {
        const dt = new Date();
        const day = String(dt.getUTCDate()).padStart(2, "0");
        const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
        const year = String(dt.getUTCFullYear());
        const hours = String(dt.getUTCHours()).padStart(2, "0");
        const minutes = String(dt.getUTCMinutes()).padStart(2, "0");
        const seconds = String(dt.getUTCSeconds()).padStart(2, "0");
        return day + "/" + month + "/" + year + " " + hours + "°" + minutes + "'" + seconds + "\" (UTC)";
    }

    function startClockFallback() {
        const datetimeElement = document.getElementById("datetime");
        function tick() {
            const stamp = formatSystemUTC();
            if (datetimeElement) {
                datetimeElement.textContent = stamp;
            }
            const osClock = document.getElementById("os-clock");
            if (osClock) {
                osClock.textContent = stamp;
            }
        }
        tick();
        setInterval(tick, 1000);
    }

    function showTinyScreen() {
        if (document.querySelector(".tiny-screen")) {
            return;
        }
        const panel = document.createElement("div");
        panel.className = "tiny-screen";
        panel.innerHTML = "<p>DISPLAY TOO SMALL<br>CONNECT A MONITOR<br><br>Wow you got a smol screen.</p>";
        document.body.appendChild(panel);
    }

    function syncTinyScreen() {
        const tiny = window.matchMedia("(max-width: 300px)").matches;
        const panel = document.querySelector(".tiny-screen");
        if (tiny) {
            showTinyScreen();
        } else if (panel) {
            panel.hidden = true;
        }
        if (!tiny && panel) {
            panel.remove();
        }
    }

    function mountOs() {
        const node = NODE_META[state.nodeId];
        const os = document.createElement("div");
        os.className = "os";
        os.id = "os";
        os.innerHTML = [
            '<header class="topbar">',
            '<button class="icon-btn" id="btn-exit" type="button" title="Disconnect" aria-label="Disconnect">X</button>',
            '<button class="icon-btn" id="btn-theme" type="button" title="Cycle theme" aria-label="Cycle theme">&#9881;</button>',
            '<button class="icon-btn" id="btn-save" type="button" title="Save session" aria-label="Save session">&#128190;</button>',
            '<div class="topbar-title">Location: ' + node.name + "@" + node.ip + "</div>",
            '<div class="topbar-meta">',
            '<span id="os-ip">' + node.ip + "</span>",
            '<span id="os-clock">--</span>',
            '<button class="icon-btn" id="btn-mail" type="button" title="Open comms" aria-label="Open comms">&#9993;</button>',
            "</div></header>",
            '<aside class="ram" aria-label="RAM usage">',
            '<div class="ram-head"><span>USED RAM:</span><span id="ram-text">286mb / 761mb</span></div>',
            '<div class="ram-meter"><div class="ram-fill" id="ram-fill"></div></div>',
            '<div class="ram-programs" id="ram-programs"></div>',
            '<pre class="ram-binary" id="ram-binary" aria-hidden="true"></pre>',
            '<div class="trace-box"><small>TRACE:</small><strong>IDLE</strong></div>',
            "</aside>",
            '<section class="module display" aria-label="Display module">',
            '<div class="module-bar"><strong>Display</strong><span id="display-path">' + node.folder + "</span></div>",
            '<div class="display-body" id="display-body"></div>',
            "</section>",
            '<section class="module netmap" aria-label="Network map">',
            '<div class="module-bar"><strong>netMap v1.7</strong><span>known nodes</span></div>',
            '<div class="netmap-body" id="netmap-body"></div>',
            "</section>",
            '<section class="module terminal" aria-label="Terminal">',
            '<div class="module-bar"><strong>Terminal</strong><span>' + node.ip + "@" + node.folder + "</span></div>",
            '<div class="terminal-body">',
            '<div class="terminal-output" id="term-out" tabindex="0"></div>',
            '<form class="terminal-form" id="term-form" autocomplete="off">',
            '<label class="prompt" for="term-in" id="term-prompt">' + node.ip + ":" + node.folder + "&gt;</label>",
            '<input id="term-in" name="cmd" spellcheck="false" aria-label="Terminal command">',
            "</form></div></section>"
        ].join("");

        const boot = document.createElement("div");
        boot.className = "boot";
        boot.id = "boot";
        boot.innerHTML = [
            '<div class="boot-panel">',
            '<p class="boot-logo">HACKNET</p>',
            '<p class="boot-sub">Na7aIV node bootstrap</p>',
            '<div class="boot-log" id="boot-log"></div>',
            '<div class="boot-bar"><span id="boot-bar"></span></div>',
            '<button class="boot-skip" id="boot-skip" type="button">Skip boot</button>',
            "</div>"
        ].join("");

        const overlay = document.createElement("div");
        overlay.className = "connect-overlay";
        overlay.id = "connect-overlay";
        overlay.hidden = true;
        overlay.innerHTML = [
            '<div class="connect-card">',
            "<h2 id=\"connect-title\">Connecting</h2>",
            '<p id="connect-status">Negotiating uplink...</p>',
            '<div class="connect-progress"><span id="connect-bar"></span></div>',
            "</div>"
        ].join("");

        const toastEl = document.createElement("div");
        toastEl.className = "toast";
        toastEl.id = "toast";
        toastEl.hidden = true;

        document.body.appendChild(os);
        document.body.appendChild(boot);
        document.body.appendChild(overlay);
        document.body.appendChild(toastEl);
        document.body.insertAdjacentHTML("beforeend", '<div class="scanlines"></div><div class="vignette"></div><div class="noise"></div>');

        renderNetmap();
        renderRamPrograms();
        startBinaryRain();
        renderDisplayHome();
        setRam(state.nodeId === "home" ? 36 : 48);
        document.body.classList.remove("fallback");
        document.body.classList.add("os-ready");
    }

    function renderRamPrograms() {
        const host = document.getElementById("ram-programs");
        if (!host) {
            return;
        }
        const node = NODE_META[state.nodeId];
        const cards = [
            ["Shell:" + node.ip, node.name, "Close"],
            ["Display", state.openFile || node.folder, "Trap"],
            ["netMap", "4 nodes", "Close"],
            ["Terminal", "HacknetOS", "Close"]
        ];
        host.innerHTML = cards.map(function (card) {
            return '<div class="ram-card"><strong>' + card[0] + "</strong><span>" + card[1] + '</span><div class="ram-card-actions"><i>' + card[2] + "</i><i>Overload</i></div></div>";
        }).join("");
    }

    function startBinaryRain() {
        const el = document.getElementById("ram-binary");
        if (!el) {
            return;
        }
        function paint() {
            let text = "";
            for (let row = 0; row < 10; row += 1) {
                let line = "";
                for (let col = 0; col < 18; col += 1) {
                    line += Math.random() > 0.5 ? "1" : "0";
                }
                text += line + "\n";
            }
            el.textContent = text;
        }
        paint();
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setInterval(paint, 420);
        }
    }

    function bindOs() {
        document.getElementById("btn-theme").addEventListener("click", cycleTheme);
        document.getElementById("btn-save").addEventListener("click", saveSession);
        document.getElementById("btn-mail").addEventListener("click", function () {
            connectTo("contacts");
        });
        document.getElementById("btn-exit").addEventListener("click", function () {
            print("Cannot terminate remote session from this shell.", "t-warn");
            toast("SESSION LOCKED");
        });
        document.getElementById("boot-skip").addEventListener("click", finishBoot);
        document.getElementById("term-form").addEventListener("submit", onCommand);
        document.getElementById("term-in").addEventListener("keydown", onTermKey);
        document.getElementById("os").addEventListener("click", function (event) {
            if (!event.target.closest("button, a, input")) {
                document.getElementById("term-in").focus();
            }
        });
        window.addEventListener("resize", function () {
            syncTinyScreen();
            setRam(state.ram);
        });
    }

    function bootSequence() {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const already = sessionStorage.getItem("na7aiv-booted") === "1";
        if (reduce || already) {
            finishBoot();
            if (already) {
                print("Uplink restored to " + NODE_META[state.nodeId].name + " [" + NODE_META[state.nodeId].ip + "]", "t-ok");
            }
            return;
        }

        const lines = [
            "HACKNET OS v0.8.1 .............. OK",
            "Loading /sys/x-server.sys ...... " + currentTheme().toUpperCase(),
            "Mounting playerComp ............ 127.0.0.1",
            "Starting RAM module ............ OK",
            "Starting Display ............... OK",
            "Starting netMap ................ OK",
            "Starting Terminal .............. OK",
            "Scanning local subnet .......... 3 hosts",
            "Session ready. Type help."
        ];
        const log = document.getElementById("boot-log");
        const bar = document.getElementById("boot-bar");
        let i = 0;

        function step() {
            if (!document.getElementById("boot") || document.getElementById("boot").hidden) {
                return;
            }
            if (i < lines.length) {
                log.textContent += (log.textContent ? "\n" : "") + lines[i];
                bar.style.width = Math.round(((i + 1) / lines.length) * 100) + "%";
                beep(240 + i * 30, 0.03);
                i += 1;
                setTimeout(step, 180);
            } else {
                setTimeout(finishBoot, 280);
            }
        }
        step();
    }

    function finishBoot() {
        const boot = document.getElementById("boot");
        if (boot) {
            boot.hidden = true;
        }
        sessionStorage.setItem("na7aiv-booted", "1");
        const node = NODE_META[state.nodeId];
        print("Hacknet OS ready.", "t-hi");
        print("Connected to " + node.name + " (" + node.ip + ")", "t-ok");
        print("Type help for commands. Click files or netMap nodes to navigate.", "t-sys");
        const input = document.getElementById("term-in");
        if (input) {
            input.focus();
        }
    }

    function renderNetmap() {
        const body = document.getElementById("netmap-body");
        const ids = ["home", "blog", "contacts", "github"];
        const lines = ids.filter(function (id) { return id !== "home"; }).map(function (id) {
            const a = NODE_LAYOUT.home;
            const b = NODE_LAYOUT[id];
            const connected = id === state.nodeId;
            return '<line class="' + (connected ? "hot" : "") + '" x1="' + a.x + '%" y1="' + a.y + '%" x2="' + b.x + '%" y2="' + b.y + '%"></line>';
        }).join("");

        const nodes = ids.map(function (id) {
            const meta = NODE_META[id];
            const pos = NODE_LAYOUT[id];
            let cls = "idle";
            if (id === "home") {
                cls = "self";
            } else if (id === state.nodeId) {
                cls = "connected";
            }
            const pulse = id === state.nodeId ? " pulse" : "";
            return '<button class="node ' + cls + pulse + '" type="button" data-node="' + id + '" data-label="' + meta.name + '" style="left:' + pos.x + "%;top:" + pos.y + '%" title="' + meta.ip + '"></button>';
        }).join("");

        body.innerHTML = [
            '<svg class="netmap-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + lines + "</svg>",
            nodes,
            '<div class="netmap-legend">',
            '<span class="legend-self">this PC</span>',
            '<span class="legend-idle">known</span>',
            '<span class="legend-connected">connected</span>',
            "</div>"
        ].join("");

        body.querySelectorAll(".node").forEach(function (btn) {
            btn.addEventListener("click", function () {
                connectTo(btn.dataset.node);
            });
        });
    }

    function renderDisplayHome() {
        const node = NODE_META[state.nodeId];
        const body = document.getElementById("display-body");
        const items = state.files.map(function (file) {
            return '<button class="fs-item" type="button" data-file="' + escapeHtml(file.name) + '"><span class="kind">[' + file.kind + ']</span><span>' + escapeHtml(file.title) + '</span><span class="meta">' + node.folder + "</span></button>";
        }).join("");

        body.innerHTML = [
            '<div class="node-head"><div><h1>' + node.name + "</h1><p>" + node.ip + " · " + node.blurb + "</p></div>",
            '<span class="badge">' + (state.nodeId === "home" ? "admin" : "shell") + "</span></div>",
            '<div class="fs-toolbar">',
            '<button class="hn-btn" type="button" data-act="scan">Scan</button>',
            '<button class="hn-btn" type="button" data-act="probe">Probe</button>',
            '<button class="hn-btn" type="button" data-act="ls">ls</button>',
            state.nodeId !== "home" ? '<button class="hn-btn" type="button" data-act="home">Disconnect</button>' : "",
            "</div>",
            '<div class="display-split">',
            '<div class="fs-list" id="fs-list">' + items + "</div>",
            '<div class="file-pane">',
            '<div class="file-view" id="file-view"></div>',
            '<div class="file-view" id="probe-view"></div>',
            "</div></div>"
        ].join("");

        body.querySelectorAll(".fs-item").forEach(function (btn) {
            btn.addEventListener("click", function () {
                openFile(btn.dataset.file);
            });
        });
        body.querySelectorAll("[data-act]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                runAction(btn.dataset.act);
            });
        });
        document.getElementById("display-path").textContent = node.folder;
        state.openFile = null;
        setRam(state.nodeId === "home" ? 36 : 48);
        if (state.files[0]) {
            openFile(state.files[0].name, true);
        }
    }

    function openFile(name, silent) {
        const file = state.files.find(function (entry) {
            return entry.name.toLowerCase() === String(name).toLowerCase();
        });
        if (!file) {
            print("File not found: " + name, "t-err");
            return;
        }
        const view = document.getElementById("file-view");
        const probe = document.getElementById("probe-view");
        probe.classList.remove("open");
        view.classList.add("open");
        view.innerHTML = file.html;
        document.querySelectorAll(".fs-item").forEach(function (btn) {
            btn.classList.toggle("active", btn.dataset.file === file.name);
        });
        document.getElementById("display-path").textContent = NODE_META[state.nodeId].folder + "/" + file.name;
        state.openFile = file.name;
        setRam(62);
        renderRamPrograms();
        if (!silent) {
            print("Opened " + file.name, "t-sys");
            beep(640, 0.04);
        }
    }

    function showProbe() {
        const node = NODE_META[state.nodeId];
        const view = document.getElementById("file-view");
        const probe = document.getElementById("probe-view");
        const rows = node.ports.map(function (port) {
            const closed = port[2] !== "OPEN" ? " closed" : "";
            return '<div class="port-row' + closed + '"><div><strong>Port#: ' + port[0] + "</strong><span>- " + port[1] + " " + port[2] + '</span></div><span class="port-icon" aria-hidden="true"></span></div>';
        }).join("");
        view.classList.remove("open");
        probe.classList.add("open");
        probe.innerHTML = [
            '<div class="port-banner">Probe Complete - Open Ports</div>',
            "<h2>" + node.name + " @" + node.ip + "</h2>",
            rows
        ].join("");
        document.querySelectorAll(".fs-item").forEach(function (btn) {
            btn.classList.remove("active");
        });
        document.getElementById("display-path").textContent = node.folder + "/probe";
        print("Probe complete on " + node.ip, "t-ok");
        setRam(55);
    }

    function runAction(act) {
        if (act === "scan") {
            cmdScan();
        } else if (act === "probe") {
            showProbe();
        } else if (act === "ls") {
            cmdLs();
        } else if (act === "home") {
            connectTo("home");
        }
    }

    function onCommand(event) {
        event.preventDefault();
        const input = document.getElementById("term-in");
        const raw = input.value.trim();
        input.value = "";
        if (!raw) {
            return;
        }
        state.history.push(raw);
        state.historyIndex = state.history.length;
        const node = NODE_META[state.nodeId];
        print(node.ip + ":" + node.folder + "> " + raw, "t-cmd");
        execute(raw);
        beep(380, 0.03);
    }

    function onTermKey(event) {
        if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!state.history.length) {
                return;
            }
            state.historyIndex = Math.max(0, state.historyIndex - 1);
            event.target.value = state.history[state.historyIndex] || "";
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            state.historyIndex = Math.min(state.history.length, state.historyIndex + 1);
            event.target.value = state.history[state.historyIndex] || "";
        }
    }

    function execute(raw) {
        const parts = raw.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const arg = parts.slice(1).join(" ");

        switch (cmd) {
            case "help":
            case "?":
                print("help          list commands", "t-sys");
                print("ls            list files on this node", "t-sys");
                print("cat <file>    open a file in Display", "t-sys");
                print("scan          pulse the netMap", "t-sys");
                print("probe         show ports on this node", "t-sys");
                print("connect <id>  home | blog | contacts | github | IP", "t-sys");
                print("disconnect    return to 127.0.0.1", "t-sys");
                print("theme <name>  blue teal green white purple mint", "t-sys");
                print("whoami / date / mail / save / clear / reboot", "t-sys");
                break;
            case "ls":
                cmdLs();
                break;
            case "cat":
            case "open":
                if (!arg) {
                    print("Usage: cat <file>", "t-warn");
                } else {
                    openFile(arg);
                }
                break;
            case "scan":
                cmdScan();
                break;
            case "probe":
            case "nmap":
                showProbe();
                break;
            case "connect":
            case "ssh":
                connectTo(resolveTarget(arg));
                break;
            case "disconnect":
            case "dc":
                connectTo("home");
                break;
            case "theme":
                if (!arg) {
                    print("Current theme: " + currentTheme() + ". Try theme teal", "t-sys");
                } else if (setTheme(arg.toLowerCase())) {
                    print("Theme set to " + arg.toLowerCase(), "t-ok");
                    toast("THEME // " + arg.toUpperCase());
                } else {
                    print("Unknown theme. Available: " + THEMES.join(", "), "t-err");
                }
                break;
            case "whoami":
                print(state.nodeId === "home" ? "na7aiv@playerComp admin" : "na7aiv@remote shell", "t-ok");
                break;
            case "date":
                print(formatSystemUTC(), "t-sys");
                break;
            case "mail":
                connectTo("contacts");
                break;
            case "save":
                saveSession();
                break;
            case "clear":
                document.getElementById("term-out").innerHTML = "";
                break;
            case "reboot":
                sessionStorage.removeItem("na7aiv-booted");
                location.reload();
                break;
            case "home":
            case "blog":
            case "contacts":
            case "github":
                connectTo(cmd);
                break;
            case "hack":
            case "porthack":
                print("This node is already under your control.", "t-warn");
                break;
            default:
                if (resolveTarget(cmd)) {
                    connectTo(resolveTarget(cmd));
                } else {
                    print("Unknown command. Type help.", "t-err");
                }
        }
    }

    function resolveTarget(value) {
        if (!value) {
            return null;
        }
        const key = value.toLowerCase();
        if (NODE_META[key]) {
            return key;
        }
        const found = Object.keys(NODE_META).find(function (id) {
            return NODE_META[id].ip === value || NODE_META[id].name.toLowerCase() === key;
        });
        return found || null;
    }

    function cmdLs() {
        if (!state.files.length) {
            print("Directory empty.", "t-sys");
            return;
        }
        state.files.forEach(function (file) {
            print(file.name, "t-hi");
        });
    }

    function cmdScan() {
        print("Scan started...", "t-sys");
        Object.keys(NODE_META).forEach(function (id, index) {
            setTimeout(function () {
                const node = NODE_META[id];
                print("  " + node.ip + "  " + node.name, id === state.nodeId ? "t-ok" : "t-hi");
                const btn = document.querySelector('.node[data-node="' + id + '"]');
                if (btn) {
                    btn.classList.add("pulse");
                    setTimeout(function () {
                        if (id !== state.nodeId) {
                            btn.classList.remove("pulse");
                        }
                    }, 900);
                }
            }, 160 * index);
        });
        setRam(58);
        setTimeout(function () {
            setRam(state.openFile ? 62 : 42);
        }, 1200);
    }

    function connectTo(target) {
        if (!target || !NODE_META[target]) {
            print("Unknown host. Try connect blog", "t-err");
            return;
        }
        const node = NODE_META[target];
        if (node.external) {
            runConnectAnimation(node, function () {
                window.open(node.external, "_blank", "noopener");
                print("External uplink opened: " + node.external, "t-ok");
            });
            return;
        }
        if (target === state.nodeId) {
            print("Already connected to " + node.ip, "t-warn");
            renderDisplayHome();
            return;
        }
        runConnectAnimation(node, function () {
            location.href = hrefFor(target);
        });
    }

    function runConnectAnimation(node, done) {
        const overlay = document.getElementById("connect-overlay");
        const title = document.getElementById("connect-title");
        const status = document.getElementById("connect-status");
        const bar = document.getElementById("connect-bar");
        overlay.hidden = false;
        title.textContent = "Connecting to " + node.ip;
        status.textContent = "PortHack // negotiating with " + node.name;
        bar.style.width = "0%";
        print("Connecting to " + node.ip + "...", "t-sys");
        setRam(74);

        let pct = 0;
        const timer = setInterval(function () {
            pct += 8 + Math.random() * 10;
            if (pct >= 100) {
                pct = 100;
                bar.style.width = "100%";
                status.textContent = "Connection established.";
                clearInterval(timer);
                setTimeout(function () {
                    overlay.hidden = true;
                    done();
                }, 220);
            } else {
                bar.style.width = pct + "%";
            }
        }, 70);
    }

    function saveSession() {
        localStorage.setItem("na7aiv-theme", currentTheme());
        toast("Session Saved");
        print("Session Saved", "t-ok");
        beep(720, 0.06);
    }

    function setRam(value) {
        state.ram = value;
        const fill = document.getElementById("ram-fill");
        const label = document.getElementById("ram-text");
        if (fill) {
            fill.style.width = value + "%";
            fill.style.height = "100%";
        }
        if (label) {
            const used = Math.round((value / 100) * 761);
            label.textContent = used + "mb / 761mb";
        }
    }

    function print(text, cls) {
        const out = document.getElementById("term-out");
        if (!out) {
            return;
        }
        const line = document.createElement("div");
        line.className = "t-line " + (cls || "");
        line.textContent = text;
        out.appendChild(line);
        out.scrollTop = out.scrollHeight;
    }

    function toast(message) {
        const el = document.getElementById("toast");
        el.hidden = false;
        el.textContent = message;
        clearTimeout(toast._timer);
        toast._timer = setTimeout(function () {
            el.hidden = true;
        }, 1600);
    }

    function beep(freq, duration) {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) {
                return;
            }
            if (!state.audio) {
                state.audio = new Ctx();
            }
            if (state.audio.state === "suspended") {
                return;
            }
            const osc = state.audio.createOscillator();
            const gain = state.audio.createGain();
            osc.frequency.value = freq;
            osc.type = "square";
            gain.gain.value = 0.015;
            osc.connect(gain);
            gain.connect(state.audio.destination);
            osc.start();
            osc.stop(state.audio.currentTime + duration);
        } catch (err) {
            /* audio is optional flavor */
        }
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    document.addEventListener("pointerdown", function unlockAudio() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) {
                return;
            }
            if (!state.audio) {
                state.audio = new Ctx();
            }
            if (state.audio.state === "suspended") {
                state.audio.resume();
            }
        } catch (err) {
            /* ignore */
        }
        document.removeEventListener("pointerdown", unlockAudio);
    }, { once: true });
})();
